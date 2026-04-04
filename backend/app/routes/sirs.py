from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.utils.auth import get_current_user, require_role
from app.models.user import User
from app.models import SIR, Youth
from app.schemas import SIRCreate, SIRUpdate, SIRResponse
from app.services import SIRService
from typing import List

router = APIRouter()


@router.get("/", response_model=List[SIRResponse])
async def list_sirs(
    youth_id: int = None,
    status: str = None,
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(200, ge=1, le=1000, description="Maximum number of records to return"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all SIRs with optional filtering"""
    filters = []
    if youth_id:
        filters.append(SIR.youth_id == youth_id)
    if status:
        filters.append(SIR.status == status)
    return SIRService.list(db, skip=skip, limit=limit, filters=filters)


@router.get("/{sir_id}", response_model=SIRResponse)
async def get_sir(sir_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get a specific SIR"""
    return SIRService.get_or_404(db, sir_id, label="SIR")


@router.post("/", response_model=SIRResponse)
async def create_sir(sir: SIRCreate, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Create a new SIR (Significant Incident Report)"""
    if not db.query(Youth).filter(Youth.id == sir.youth_id, Youth.is_deleted == False).first():  # noqa: E712
        raise HTTPException(status_code=400, detail="Youth not found")
    return SIRService.create(db, sir)


@router.put("/{sir_id}", response_model=SIRResponse)
async def update_sir(sir_id: int, sir: SIRUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Update a SIR"""
    return SIRService.update(db, sir_id, sir)


@router.delete("/{sir_id}")
async def delete_sir(sir_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Delete a SIR"""
    SIRService.delete(db, sir_id)
    return {"message": "SIR deleted successfully"}
