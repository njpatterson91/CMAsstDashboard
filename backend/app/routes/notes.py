from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from app.database import get_db
from app.models import Note, Staff, Youth
from app.schemas import NoteCreate, NoteUpdate, NoteResponse, NoteWithRelations
from typing import List, Optional
from datetime import datetime, timedelta

router = APIRouter()


@router.get("/", response_model=List[NoteWithRelations])
async def list_notes(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    category: Optional[str] = None,
    priority: Optional[str] = None,
    status: Optional[str] = None,
    assigned_to_staff_id: Optional[int] = None,
    assigned_to_youth_id: Optional[int] = None,
    created_by_id: Optional[int] = None,
    is_completed: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    """Get all notes with optional filtering"""
    query = db.query(Note).options(
        joinedload(Note.created_by),
        joinedload(Note.assigned_to_staff),
        joinedload(Note.assigned_to_youth)
    )
    
    # Filter by date range
    if start_date:
        query = query.filter(Note.start_date >= datetime.fromisoformat(start_date))
    if end_date:
        query = query.filter(Note.start_date <= datetime.fromisoformat(end_date))
    
    # Filter by other fields
    if category:
        query = query.filter(Note.category == category)
    if priority:
        query = query.filter(Note.priority == priority)
    if status:
        query = query.filter(Note.status == status)
    if assigned_to_staff_id:
        query = query.filter(Note.assigned_to_staff_id == assigned_to_staff_id)
    if assigned_to_youth_id:
        query = query.filter(Note.assigned_to_youth_id == assigned_to_youth_id)
    if created_by_id:
        query = query.filter(Note.created_by_id == created_by_id)
    if is_completed is not None:
        query = query.filter(Note.is_completed == is_completed)
    
    notes = query.order_by(Note.start_date.desc()).all()
    
    # Convert relationships to dicts for response
    result = []
    for note in notes:
        note_dict = {
            **NoteResponse.from_orm(note).model_dump(),
            'created_by': {
                'id': note.created_by.id,
                'first_name': note.created_by.first_name,
                'last_name': note.created_by.last_name
            } if note.created_by else None,
            'assigned_to_staff': {
                'id': note.assigned_to_staff.id,
                'first_name': note.assigned_to_staff.first_name,
                'last_name': note.assigned_to_staff.last_name
            } if note.assigned_to_staff else None,
            'assigned_to_youth': {
                'id': note.assigned_to_youth.id,
                'first_name': note.assigned_to_youth.first_name,
                'last_name': note.assigned_to_youth.last_name
            } if note.assigned_to_youth else None
        }
        result.append(note_dict)
    
    return result


@router.get("/upcoming", response_model=List[NoteWithRelations])
async def get_upcoming_notes(
    days: int = Query(7, ge=1, le=90),
    db: Session = Depends(get_db)
):
    """Get notes upcoming in the next N days"""
    now = datetime.utcnow()
    end_date = now + timedelta(days=days)
    
    notes = db.query(Note).options(
        joinedload(Note.created_by),
        joinedload(Note.assigned_to_staff),
        joinedload(Note.assigned_to_youth)
    ).filter(
        Note.start_date >= now,
        Note.start_date <= end_date,
        Note.status == 'active'
    ).order_by(Note.start_date).all()
    
    result = []
    for note in notes:
        note_dict = {
            **NoteResponse.from_orm(note).model_dump(),
            'created_by': {
                'id': note.created_by.id,
                'first_name': note.created_by.first_name,
                'last_name': note.created_by.last_name
            } if note.created_by else None,
            'assigned_to_staff': {
                'id': note.assigned_to_staff.id,
                'first_name': note.assigned_to_staff.first_name,
                'last_name': note.assigned_to_staff.last_name
            } if note.assigned_to_staff else None,
            'assigned_to_youth': {
                'id': note.assigned_to_youth.id,
                'first_name': note.assigned_to_youth.first_name,
                'last_name': note.assigned_to_youth.last_name
            } if note.assigned_to_youth else None
        }
        result.append(note_dict)
    
    return result


@router.get("/{note_id}", response_model=NoteWithRelations)
async def get_note(note_id: int, db: Session = Depends(get_db)):
    """Get a specific note"""
    note = db.query(Note).options(
        joinedload(Note.created_by),
        joinedload(Note.assigned_to_staff),
        joinedload(Note.assigned_to_youth)
    ).filter(Note.id == note_id).first()
    
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    
    return {
        **NoteResponse.from_orm(note).model_dump(),
        'created_by': {
            'id': note.created_by.id,
            'first_name': note.created_by.first_name,
            'last_name': note.created_by.last_name
        } if note.created_by else None,
        'assigned_to_staff': {
            'id': note.assigned_to_staff.id,
            'first_name': note.assigned_to_staff.first_name,
            'last_name': note.assigned_to_staff.last_name
        } if note.assigned_to_staff else None,
        'assigned_to_youth': {
            'id': note.assigned_to_youth.id,
            'first_name': note.assigned_to_youth.first_name,
            'last_name': note.assigned_to_youth.last_name
        } if note.assigned_to_youth else None
    }


@router.post("/", response_model=NoteResponse)
async def create_note(note: NoteCreate, db: Session = Depends(get_db)):
    """Create a new note"""
    # Validate creator exists
    if not db.query(Staff).filter(Staff.id == note.created_by_id).first():
        raise HTTPException(status_code=400, detail="Creator staff not found")
    
    # Validate assigned staff if provided
    if note.assigned_to_staff_id:
        if not db.query(Staff).filter(Staff.id == note.assigned_to_staff_id).first():
            raise HTTPException(status_code=400, detail="Assigned staff not found")
    
    # Validate assigned youth if provided
    if note.assigned_to_youth_id:
        if not db.query(Youth).filter(Youth.id == note.assigned_to_youth_id).first():
            raise HTTPException(status_code=400, detail="Assigned youth not found")
    
    db_note = Note(**note.model_dump())
    db.add(db_note)
    db.commit()
    db.refresh(db_note)
    return db_note


@router.put("/{note_id}", response_model=NoteResponse)
async def update_note(note_id: int, note: NoteUpdate, db: Session = Depends(get_db)):
    """Update a note"""
    db_note = db.query(Note).filter(Note.id == note_id).first()
    if not db_note:
        raise HTTPException(status_code=404, detail="Note not found")
    
    update_data = note.model_dump(exclude_unset=True)
    
    # Validate assigned staff if being updated
    if 'assigned_to_staff_id' in update_data and update_data['assigned_to_staff_id']:
        if not db.query(Staff).filter(Staff.id == update_data['assigned_to_staff_id']).first():
            raise HTTPException(status_code=400, detail="Assigned staff not found")
    
    # Validate assigned youth if being updated
    if 'assigned_to_youth_id' in update_data and update_data['assigned_to_youth_id']:
        if not db.query(Youth).filter(Youth.id == update_data['assigned_to_youth_id']).first():
            raise HTTPException(status_code=400, detail="Assigned youth not found")
    
    for field, value in update_data.items():
        setattr(db_note, field, value)
    
    db_note.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(db_note)
    return db_note


@router.delete("/{note_id}")
async def delete_note(note_id: int, db: Session = Depends(get_db)):
    """Delete a note"""
    db_note = db.query(Note).filter(Note.id == note_id).first()
    if not db_note:
        raise HTTPException(status_code=404, detail="Note not found")
    
    db.delete(db_note)
    db.commit()
    return {"message": "Note deleted successfully"}


@router.post("/{note_id}/complete", response_model=NoteResponse)
async def mark_note_complete(note_id: int, db: Session = Depends(get_db)):
    """Mark a note as completed"""
    db_note = db.query(Note).filter(Note.id == note_id).first()
    if not db_note:
        raise HTTPException(status_code=404, detail="Note not found")
    
    db_note.is_completed = True
    db_note.completed_at = datetime.utcnow()
    db_note.status = 'completed'
    db.commit()
    db.refresh(db_note)
    return db_note


@router.post("/{note_id}/reopen", response_model=NoteResponse)
async def reopen_note(note_id: int, db: Session = Depends(get_db)):
    """Reopen a completed note"""
    db_note = db.query(Note).filter(Note.id == note_id).first()
    if not db_note:
        raise HTTPException(status_code=404, detail="Note not found")
    
    db_note.is_completed = False
    db_note.completed_at = None
    db_note.status = 'active'
    db.commit()
    db.refresh(db_note)
    return db_note
