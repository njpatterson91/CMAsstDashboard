"""
Notes API – thin route layer.

All business logic lives in ``NoteService``.  Route handlers parse
query params, call the service, and serialise the result.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from app.database import get_db
from app.utils.auth import get_current_user, require_role
from app.models.user import User
from app.schemas.note import (
    NoteCreate, NoteUpdate, NoteResponse, NoteWithRelations,
)
from app.services.note_service import NoteService

router = APIRouter()


# ── helpers ──────────────────────────────────────────────────

def _serialise(note) -> dict:
    """Turn a Note ORM instance into a NoteWithRelations-compatible dict."""
    data = NoteResponse.model_validate(note).model_dump()
    data["created_by"] = (
        {
            "id": note.created_by.id,
            "full_name": note.created_by.full_name,
            "email": note.created_by.email,
        }
        if note.created_by
        else None
    )
    return data


# ── List ─────────────────────────────────────────────────────

@router.get("/", response_model=List[NoteWithRelations])
async def list_notes(
    search: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    category: Optional[str] = None,
    priority: Optional[str] = None,
    status: Optional[str] = None,
    entity_type: Optional[str] = None,
    entity_id: Optional[int] = None,
    is_pinned: Optional[bool] = None,
    created_by_user_id: Optional[int] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(200, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List notes with rich filtering, text search, and pagination."""
    notes = NoteService.list_notes(
        db,
        search=search,
        start_date=datetime.fromisoformat(start_date) if start_date else None,
        end_date=datetime.fromisoformat(end_date) if end_date else None,
        category=category,
        priority=priority,
        status=status,
        entity_type=entity_type,
        entity_id=entity_id,
        is_pinned=is_pinned,
        created_by_user_id=created_by_user_id,
        skip=skip,
        limit=limit,
    )
    return [_serialise(n) for n in notes]


# ── Get single ───────────────────────────────────────────────

@router.get("/{note_id}", response_model=NoteWithRelations)
async def get_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    note = NoteService.get_with_relations(db, note_id)
    return _serialise(note)


# ── Create ───────────────────────────────────────────────────

@router.post("/", response_model=NoteResponse)
async def create_note(
    data: NoteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "case_manager")),
):
    """Create a note. ``created_by_user_id`` is set from the JWT."""
    return NoteService.create_note(db, data, current_user)


# ── Update ───────────────────────────────────────────────────

@router.put("/{note_id}", response_model=NoteResponse)
async def update_note(
    note_id: int,
    data: NoteUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return NoteService.update_note(db, note_id, data)


# ── Delete ───────────────────────────────────────────────────

@router.delete("/{note_id}")
async def delete_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "case_manager")),
):
    NoteService.delete(db, note_id)
    return {"message": "Note deleted successfully"}


# ── Status transitions ───────────────────────────────────────

@router.post("/{note_id}/complete", response_model=NoteResponse)
async def mark_note_complete(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return NoteService.mark_complete(db, note_id)


@router.post("/{note_id}/reopen", response_model=NoteResponse)
async def reopen_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return NoteService.reopen(db, note_id)


# ── Pin toggle ───────────────────────────────────────────────

@router.post("/{note_id}/pin", response_model=NoteResponse)
async def toggle_pin(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return NoteService.toggle_pin(db, note_id)
