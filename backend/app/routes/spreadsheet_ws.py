"""
WebSocket endpoint for real-time spreadsheet collaboration.
Handles presence, cell updates, and cell focus/blur events.
"""

import json
import logging
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, Depends
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.config import SECRET_KEY, ALGORITHM
from app.database import get_db
from app.models.user import User
from app.models.token_blocklist import TokenBlocklist
from app.utils.ws_manager import ws_manager

logger = logging.getLogger(__name__)

router = APIRouter()


def _authenticate_ws_token(token: str, db: Session) -> Optional[User]:
    """Validate JWT token for WebSocket connection (cannot use Depends)."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: Optional[str] = payload.get("sub")
        token_type: Optional[str] = payload.get("type")
        jti: Optional[str] = payload.get("jti")
        if email is None or token_type != "access":
            return None
        # Check blocklist
        if jti:
            blocked = db.query(TokenBlocklist).filter(TokenBlocklist.jti == jti).first()
            if blocked:
                return None
        user = db.query(User).filter(User.email == email).first()
        if user is None or not user.is_active:
            return None
        return user
    except JWTError:
        return None


@router.websocket("/ws/spreadsheets/{spreadsheet_id}")
async def spreadsheet_ws(
    websocket: WebSocket,
    spreadsheet_id: int,
    token: str = Query(...),
):
    """
    WebSocket endpoint for spreadsheet collaboration.

    Connect: ws://host/ws/spreadsheets/{id}?token=<jwt>

    Message types (client -> server):
    - cell_update: { type: "cell_update", row_id, column_id, value }
    - cell_focus:  { type: "cell_focus", row_id, column_id }
    - cell_blur:   { type: "cell_blur", row_id, column_id }
    - cursor_move: { type: "cursor_move", row_id, column_id }

    Message types (server -> client):
    - user_joined: { type: "user_joined", user_id, username, display_name }
    - user_left:   { type: "user_left", user_id, username, display_name }
    - cell_update: { type: "cell_update", user_id, username, row_id, column_id, value }
    - cell_focus:  { type: "cell_focus", user_id, username, row_id, column_id }
    - cell_blur:   { type: "cell_blur", user_id, username, row_id, column_id }
    - presence:    { type: "presence", users: [...] }
    """
    # Authenticate via query param token
    db = next(get_db())
    try:
        user = _authenticate_ws_token(token, db)
        if not user:
            await websocket.close(code=4003, reason="Authentication failed")
            return

        # Check feature access
        if not user.has_feature("spreadsheets"):
            await websocket.close(code=4003, reason="No access to spreadsheets feature")
            return

        display_name = f"{user.first_name or ''} {user.last_name or ''}".strip() or user.username

        await ws_manager.connect(
            websocket=websocket,
            spreadsheet_id=spreadsheet_id,
            user_id=user.id,
            username=user.username,
            display_name=display_name,
        )

        # Send current presence list to the newly connected user
        users = ws_manager.get_room_users(spreadsheet_id)
        await websocket.send_text(json.dumps({
            "type": "presence",
            "users": users,
        }))

        # Listen for messages
        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                continue

            msg_type = msg.get("type")
            timestamp = datetime.now(timezone.utc).isoformat()

            if msg_type == "cell_update":
                await ws_manager.broadcast(spreadsheet_id, {
                    "type": "cell_update",
                    "user_id": user.id,
                    "username": user.username,
                    "row_id": msg.get("row_id"),
                    "column_id": msg.get("column_id"),
                    "value": msg.get("value"),
                    "timestamp": timestamp,
                }, exclude_user=user.id)

            elif msg_type == "cell_focus":
                row_id = msg.get("row_id")
                col_id = msg.get("column_id")
                ws_manager.set_user_editing(spreadsheet_id, user.id, row_id, col_id)
                await ws_manager.broadcast(spreadsheet_id, {
                    "type": "cell_focus",
                    "user_id": user.id,
                    "username": user.username,
                    "row_id": row_id,
                    "column_id": col_id,
                    "timestamp": timestamp,
                }, exclude_user=user.id)

            elif msg_type == "cell_blur":
                ws_manager.set_user_editing(spreadsheet_id, user.id, None, None)
                await ws_manager.broadcast(spreadsheet_id, {
                    "type": "cell_blur",
                    "user_id": user.id,
                    "username": user.username,
                    "row_id": msg.get("row_id"),
                    "column_id": msg.get("column_id"),
                    "timestamp": timestamp,
                }, exclude_user=user.id)

            elif msg_type == "cursor_move":
                await ws_manager.broadcast(spreadsheet_id, {
                    "type": "cursor_move",
                    "user_id": user.id,
                    "username": user.username,
                    "row_id": msg.get("row_id"),
                    "column_id": msg.get("column_id"),
                    "timestamp": timestamp,
                }, exclude_user=user.id)

    except WebSocketDisconnect:
        await ws_manager.disconnect(spreadsheet_id, user.id)
    except Exception as e:
        logger.error("WS error for user=%s sheet=%s: %s", user.username if user else "?", spreadsheet_id, e)
        try:
            await ws_manager.disconnect(spreadsheet_id, user.id if user else 0)
        except Exception:
            pass
    finally:
        db.close()
