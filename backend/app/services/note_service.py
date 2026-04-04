"""
Note Service – Business logic for the unified notes system.

Centralises query-building, ownership assignment, text search, and
status transitions so that route handlers stay thin.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, List, Optional

from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.models import Note, NoteStatus
from app.models.user import User
from app.schemas.note import NoteCreate, NoteUpdate
from app.services.base import CRUDBase


class NoteService(CRUDBase[Note, NoteCreate, NoteUpdate]):
    model = Note

    # ── List with rich filtering ──────────────────────────────

    @classmethod
    def list_notes(
        cls,
        db: Session,
        *,
        search: Optional[str] = None,
        category: Optional[str] = None,
        priority: Optional[str] = None,
        status: Optional[str] = None,
        entity_type: Optional[str] = None,
        entity_id: Optional[int] = None,
        is_pinned: Optional[bool] = None,
        created_by_user_id: Optional[int] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        skip: int = 0,
        limit: int = 200,
    ) -> List[Note]:
        query = (
            db.query(Note)
            .filter(Note.is_deleted == False)  # noqa: E712
            .options(joinedload(Note.created_by))
        )

        # Date range
        if start_date:
            query = query.filter(Note.start_date >= start_date)
        if end_date:
            query = query.filter(Note.start_date <= end_date)

        # Exact-match filters
        if category:
            query = query.filter(Note.category == category)
        if priority:
            query = query.filter(Note.priority == priority)
        if status:
            query = query.filter(Note.status == status)
        if entity_type:
            query = query.filter(Note.entity_type == entity_type)
        if entity_id is not None:
            query = query.filter(Note.entity_id == entity_id)
        if is_pinned is not None:
            query = query.filter(Note.is_pinned == is_pinned)
        if created_by_user_id is not None:
            query = query.filter(Note.created_by_user_id == created_by_user_id)

        # Text search on title + content
        if search:
            like = f"%{search}%"
            query = query.filter(
                or_(Note.title.ilike(like), Note.content.ilike(like))
            )

        return (
            query
            .order_by(Note.is_pinned.desc(), Note.start_date.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

    # ── Get single with relations ─────────────────────────────

    @classmethod
    def get_with_relations(cls, db: Session, note_id: int) -> Note:
        note = (
            db.query(Note)
            .options(joinedload(Note.created_by))
            .filter(Note.id == note_id, Note.is_deleted == False)  # noqa: E712
            .first()
        )
        if not note:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Note not found")
        return note

    # ── Create (sets ownership from auth) ─────────────────────

    @classmethod
    def create_note(
        cls, db: Session, data: NoteCreate, user: User,
    ) -> Note:
        now = datetime.now(timezone.utc)
        note = Note(**data.model_dump())
        note.created_by_user_id = user.id
        # Ensure timestamps are set (SQLite may lose server_default after
        # batch migrations, so always set them explicitly).
        if note.created_at is None:
            note.created_at = now
        if note.updated_at is None:
            note.updated_at = now
        db.add(note)
        db.commit()
        db.refresh(note)
        return note

    # ── Update ────────────────────────────────────────────────

    @classmethod
    def update_note(
        cls, db: Session, note_id: int, data: NoteUpdate,
    ) -> Note:
        note = cls.get_or_404(db, note_id)
        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(note, field, value)
        note.updated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(note)
        return note

    # ── Status transitions ────────────────────────────────────

    @classmethod
    def mark_complete(cls, db: Session, note_id: int) -> Note:
        note = cls.get_or_404(db, note_id)
        note.status = NoteStatus.COMPLETED
        note.completed_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(note)
        return note

    @classmethod
    def reopen(cls, db: Session, note_id: int) -> Note:
        note = cls.get_or_404(db, note_id)
        note.status = NoteStatus.ACTIVE
        note.completed_at = None
        db.commit()
        db.refresh(note)
        return note

    # ── Pin toggle ────────────────────────────────────────────

    @classmethod
    def toggle_pin(cls, db: Session, note_id: int) -> Note:
        note = cls.get_or_404(db, note_id)
        note.is_pinned = not note.is_pinned
        db.commit()
        db.refresh(note)
        return note
