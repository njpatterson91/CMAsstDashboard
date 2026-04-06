from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from app.database import get_db
from app.utils.auth import get_current_user, require_role
from app.models.user import User
from app.models import SIR, Youth, OffenseCategory, OffenseCategoryType
from app.schemas import SIRCreate, SIRUpdate, SIRResponse
from app.services import SIRService
from typing import List

router = APIRouter()


def _validate_offense_category(db: Session, offense_category_id: int) -> OffenseCategory:
    """Validate that the offense category exists and is of type Major Offense SIR."""
    cat = db.query(OffenseCategory).filter(
        OffenseCategory.id == offense_category_id,
        OffenseCategory.is_active == True,  # noqa: E712
    ).first()
    if not cat:
        raise HTTPException(status_code=400, detail="Offense category not found")
    if cat.category_type != OffenseCategoryType.MAJOR_OFFENSE_SIR:
        raise HTTPException(status_code=400, detail="Offense category must be of type 'Major Offense SIR'")
    return cat


def _sir_to_response(sir: SIR) -> dict:
    """Convert SIR model to response dict with offense_category_name."""
    data = {
        "id": sir.id,
        "youth_id": sir.youth_id,
        "offense_category_id": sir.offense_category_id,
        "offense_category_name": sir.offense_category.category_name if sir.offense_category else None,
        "title": sir.title,
        "description": sir.description,
        "status": sir.status,
        "date_created": sir.date_created,
        "date_modified": sir.date_modified,
    }
    return data


@router.get("/", response_model=List[SIRResponse])
async def list_sirs(
    youth_id: int = None,
    offense_category_id: int = None,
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
    if offense_category_id:
        filters.append(SIR.offense_category_id == offense_category_id)
    if status:
        filters.append(SIR.status == status)
    sirs = (
        db.query(SIR)
        .options(joinedload(SIR.offense_category))
        .filter(SIR.is_deleted == False)  # noqa: E712
    )
    for f in filters:
        sirs = sirs.filter(f)
    sirs = sirs.offset(skip).limit(limit).all()
    return [_sir_to_response(s) for s in sirs]


@router.get("/{sir_id}", response_model=SIRResponse)
async def get_sir(sir_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get a specific SIR"""
    sir = (
        db.query(SIR)
        .options(joinedload(SIR.offense_category))
        .filter(SIR.id == sir_id, SIR.is_deleted == False)  # noqa: E712
        .first()
    )
    if not sir:
        raise HTTPException(status_code=404, detail="SIR not found")
    return _sir_to_response(sir)


@router.post("/", response_model=SIRResponse)
async def create_sir(sir: SIRCreate, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Create a new SIR (Significant Incident Report)"""
    if not db.query(Youth).filter(Youth.id == sir.youth_id, Youth.is_deleted == False).first():  # noqa: E712
        raise HTTPException(status_code=400, detail="Youth not found")
    _validate_offense_category(db, sir.offense_category_id)
    created = SIRService.create(db, sir)
    # Re-fetch with joined offense_category
    created = (
        db.query(SIR)
        .options(joinedload(SIR.offense_category))
        .filter(SIR.id == created.id)
        .first()
    )
    return _sir_to_response(created)


@router.put("/{sir_id}", response_model=SIRResponse)
async def update_sir(sir_id: int, sir: SIRUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Update a SIR"""
    if sir.offense_category_id is not None:
        _validate_offense_category(db, sir.offense_category_id)
    updated = SIRService.update(db, sir_id, sir)
    # Re-fetch with joined offense_category
    updated = (
        db.query(SIR)
        .options(joinedload(SIR.offense_category))
        .filter(SIR.id == updated.id)
        .first()
    )
    return _sir_to_response(updated)


@router.delete("/{sir_id}")
async def delete_sir(sir_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Delete a SIR"""
    SIRService.delete(db, sir_id)
    return {"message": "SIR deleted successfully"}
