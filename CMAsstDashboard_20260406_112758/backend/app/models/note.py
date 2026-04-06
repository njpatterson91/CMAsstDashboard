"""
Unified Note model.

Replaces both the old ``notes`` table (planner/calendar) and the
``youth_notes`` table (profile notes).  Every note is now a single
record that can optionally be linked to an entity (youth or staff)
via the polymorphic ``entity_type`` / ``entity_id`` pair.

Ownership always points to ``users.id`` (the authenticated user),
fixing the previous mismatch where ``created_by_id`` referenced
``staff.id`` but the frontend sent ``User.id``.
"""

from datetime import datetime, timezone

from sqlalchemy import (
    Column, Integer, String, Text, DateTime, Boolean, ForeignKey, Index, func,
)
from sqlalchemy.orm import relationship

from app.database import Base
from app.models.mixins import SoftDeleteMixin


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Note(SoftDeleteMixin, Base):
    __tablename__ = "notes"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    content = Column(Text)

    # ── Scheduling ────────────────────────────────────────────
    start_date = Column(DateTime(timezone=True), nullable=False, index=True)
    end_date = Column(DateTime(timezone=True))
    all_day = Column(Boolean, default=False)

    # ── Categorisation ────────────────────────────────────────
    category = Column(String(50), default="general")   # NoteCategory enum value
    priority = Column(String(20), default="medium")     # NotePriority enum value

    # ── Entity linking (polymorphic) ──────────────────────────
    # entity_type: "youth" | "staff" | NULL (general / unlinked)
    entity_type = Column(String(50), index=True)
    entity_id = Column(Integer, index=True)

    # ── Status ────────────────────────────────────────────────
    status = Column(String(50), default="active", index=True)  # NoteStatus enum
    completed_at = Column(DateTime(timezone=True))

    # ── Flags ─────────────────────────────────────────────────
    is_pinned = Column(Boolean, default=False)

    # ── Ownership ─────────────────────────────────────────────
    created_by_user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        index=True,
    )

    # ── Timestamps ────────────────────────────────────────────
    created_at = Column(
        DateTime(timezone=True), default=_utcnow, server_default=func.now(),
    )
    updated_at = Column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow,
        server_default=func.now(),
    )

    # ── Relationships ─────────────────────────────────────────
    created_by = relationship("User", foreign_keys=[created_by_user_id])

    # ── Composite index for entity-scoped queries ─────────────
    __table_args__ = (
        Index("ix_notes_entity", "entity_type", "entity_id"),
    )

    def __repr__(self) -> str:
        return (
            f"<Note(id={self.id}, title={self.title!r}, "
            f"entity_type={self.entity_type}, entity_id={self.entity_id})>"
        )
