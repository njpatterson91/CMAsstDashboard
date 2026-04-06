"""
Pydantic schemas for the unified Note system.

Key changes from the original:
- ``created_by_id`` removed from create payload – the server sets
  ``created_by_user_id`` from the JWT-authenticated user.
- Recurrence / reminder fields removed (phantom features).
- ``is_completed`` removed – use ``status`` as single source of truth.
- Entity linking via ``entity_type`` / ``entity_id`` replaces the
  old ``assigned_to_staff_id`` / ``assigned_to_youth_id`` columns.
"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime

from app.models.enums import NoteStatus, NotePriority, NoteCategory


# ── Lightweight embedded schemas ──────────────────────────────

class UserSummary(BaseModel):
    id: int
    full_name: Optional[str] = None
    email: str
    model_config = ConfigDict(from_attributes=True)


# ── Core schemas ──────────────────────────────────────────────

class NoteBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    content: Optional[str] = Field(None, max_length=10000)

    # Scheduling
    start_date: datetime
    end_date: Optional[datetime] = None
    all_day: bool = False

    # Categorisation
    category: Optional[NoteCategory] = NoteCategory.GENERAL
    priority: NotePriority = NotePriority.MEDIUM

    # Entity linking
    entity_type: Optional[str] = Field(None, max_length=50)
    entity_id: Optional[int] = None

    # Status / flags
    status: NoteStatus = NoteStatus.ACTIVE
    is_pinned: bool = False


class NoteCreate(NoteBase):
    """
    Payload for creating a note.
    ``created_by_user_id`` is NOT in the payload – the route handler
    sets it from the authenticated user's JWT.
    """
    pass


class NoteUpdate(BaseModel):
    """Partial-update payload.  Every field is optional."""
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    content: Optional[str] = Field(None, max_length=10000)
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    all_day: Optional[bool] = None
    category: Optional[NoteCategory] = None
    priority: Optional[NotePriority] = None
    entity_type: Optional[str] = Field(None, max_length=50)
    entity_id: Optional[int] = None
    status: Optional[NoteStatus] = None
    is_pinned: Optional[bool] = None


class NoteResponse(NoteBase):
    id: int
    created_by_user_id: Optional[int] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NoteWithRelations(NoteResponse):
    """Note enriched with the owner's summary info."""
    created_by: Optional[UserSummary] = None

    model_config = ConfigDict(from_attributes=True)
