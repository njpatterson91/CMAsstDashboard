"""
WebSocket connection manager for real-time spreadsheet collaboration.
Handles per-spreadsheet rooms, broadcasting, and presence tracking.
"""

from __future__ import annotations

import json
import logging
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any

from fastapi import WebSocket

logger = logging.getLogger(__name__)


@dataclass
class ConnectedUser:
    """Represents a user connected to a spreadsheet room."""
    user_id: int
    username: str
    display_name: str
    websocket: WebSocket
    connected_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    editing_cell: tuple[int, int] | None = None  # (row_id, column_id)


class SpreadsheetWSManager:
    """
    Manages WebSocket connections for spreadsheet collaboration.
    Each spreadsheet has its own "room" of connected users.
    """

    def __init__(self) -> None:
        # room_id (spreadsheet_id) -> { connection_id -> ConnectedUser }
        self._rooms: dict[int, dict[str, ConnectedUser]] = {}

    def _connection_id(self, spreadsheet_id: int, user_id: int) -> str:
        return f"{spreadsheet_id}:{user_id}"

    async def connect(
        self,
        websocket: WebSocket,
        spreadsheet_id: int,
        user_id: int,
        username: str,
        display_name: str,
    ) -> None:
        """Accept WebSocket and add user to the spreadsheet room."""
        await websocket.accept()

        conn_id = self._connection_id(spreadsheet_id, user_id)
        user = ConnectedUser(
            user_id=user_id,
            username=username,
            display_name=display_name,
            websocket=websocket,
        )

        if spreadsheet_id not in self._rooms:
            self._rooms[spreadsheet_id] = {}

        # If user already has a connection, close the old one
        if conn_id in self._rooms[spreadsheet_id]:
            old = self._rooms[spreadsheet_id][conn_id]
            try:
                await old.websocket.close(code=4001, reason="Replaced by new connection")
            except Exception:
                pass

        self._rooms[spreadsheet_id][conn_id] = user
        logger.info(
            "WS connected: user=%s sheet=%s room_size=%d",
            username, spreadsheet_id, len(self._rooms[spreadsheet_id]),
        )

        # Notify room of new presence
        await self.broadcast(spreadsheet_id, {
            "type": "user_joined",
            "user_id": user_id,
            "username": username,
            "display_name": display_name,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }, exclude_user=None)  # Include the joiner so they get the ack

    async def disconnect(self, spreadsheet_id: int, user_id: int) -> None:
        """Remove user from the spreadsheet room."""
        conn_id = self._connection_id(spreadsheet_id, user_id)
        room = self._rooms.get(spreadsheet_id)
        if not room:
            return

        user = room.pop(conn_id, None)
        if not user:
            return

        # Clean up empty rooms
        if not room:
            del self._rooms[spreadsheet_id]

        logger.info("WS disconnected: user=%s sheet=%s", user.username, spreadsheet_id)

        # Notify remaining users
        await self.broadcast(spreadsheet_id, {
            "type": "user_left",
            "user_id": user_id,
            "username": user.username,
            "display_name": user.display_name,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        })

    async def broadcast(
        self,
        spreadsheet_id: int,
        message: dict[str, Any],
        exclude_user: int | None = None,
    ) -> None:
        """Send a message to all connected users in a spreadsheet room."""
        room = self._rooms.get(spreadsheet_id)
        if not room:
            return

        payload = json.dumps(message)
        dead_connections: list[str] = []

        for conn_id, user in room.items():
            if exclude_user is not None and user.user_id == exclude_user:
                continue
            try:
                await user.websocket.send_text(payload)
            except Exception:
                dead_connections.append(conn_id)
                logger.warning("Failed to send to user=%s, marking for removal", user.username)

        # Clean up dead connections
        for conn_id in dead_connections:
            room.pop(conn_id, None)

        if room is not None and not room:
            self._rooms.pop(spreadsheet_id, None)

    def get_room_users(self, spreadsheet_id: int) -> list[dict[str, Any]]:
        """Get list of currently connected users in a spreadsheet room."""
        room = self._rooms.get(spreadsheet_id, {})
        return [
            {
                "user_id": u.user_id,
                "username": u.username,
                "display_name": u.display_name,
                "editing_cell": (
                    {"row_id": u.editing_cell[0], "column_id": u.editing_cell[1]}
                    if u.editing_cell
                    else None
                ),
            }
            for u in room.values()
        ]

    def set_user_editing(
        self, spreadsheet_id: int, user_id: int, row_id: int | None, column_id: int | None
    ) -> None:
        """Track which cell a user is currently editing."""
        conn_id = self._connection_id(spreadsheet_id, user_id)
        room = self._rooms.get(spreadsheet_id)
        if not room:
            return
        user = room.get(conn_id)
        if user:
            user.editing_cell = (row_id, column_id) if row_id and column_id else None


# Singleton instance
ws_manager = SpreadsheetWSManager()
