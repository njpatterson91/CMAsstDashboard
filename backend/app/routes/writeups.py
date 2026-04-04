"""
Core writeup CRUD endpoints — offense categories, resident responses,
board outcomes, and writeup create/read/update/delete.

PDF handling lives in writeup_pdfs.py; reports in writeup_reports.py.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
import logging
from typing import List, Optional
from datetime import datetime

from app.database import get_db
from app.utils.auth import get_current_user, require_role
from app.models.user import User
from app.models import (
    Writeup, Youth, OffenseCategory, ResidentResponse,
    DisciplinaryBoardOutcome, WriteupStatus,
)
from app.schemas import (
    WriteupCreate, WriteupUpdate, WriteupResponse, WriteupDetail,
    OffenseCategoryCreate, OffenseCategoryResponse,
    ResidentResponseResponse, DisciplinaryBoardOutcomeResponse,
)
from app.config import PDFS_DIR
from app.utils.pdf_handler import PDFHandler

logger = logging.getLogger(__name__)

router = APIRouter()

# Ensure PDF directory exists
PDFS_DIR.mkdir(parents=True, exist_ok=True)


# ============== OFFENSE CATEGORIES ==============
@router.get("/offense-categories/", response_model=List[OffenseCategoryResponse])
async def get_offense_categories(category_type: str = Query(None), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get all offense categories, optionally filtered by type"""
    query = db.query(OffenseCategory).filter(OffenseCategory.is_active == True).order_by(OffenseCategory.order)
    
    if category_type:
        query = query.filter(OffenseCategory.category_type == category_type)
    
    return query.all()


@router.post("/offense-categories/", response_model=OffenseCategoryResponse)
async def create_offense_category(category: OffenseCategoryCreate, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Create a new offense category"""
    db_category = OffenseCategory(**category.model_dump())
    db.add(db_category)
    try:
        db.commit()
        db.refresh(db_category)
        return db_category
    except Exception as e:
        db.rollback()
        logger.exception("Error creating offense category")
        raise HTTPException(status_code=400, detail="Error creating offense category")


# ============== RESIDENT RESPONSES ==============
@router.get("/resident-responses/", response_model=List[ResidentResponseResponse])
async def get_resident_responses(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get all resident response options"""
    return db.query(ResidentResponse).all()


# ============== DISCIPLINARY BOARD OUTCOMES ==============
@router.get("/board-outcomes/", response_model=List[DisciplinaryBoardOutcomeResponse])
async def get_board_outcomes(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get all disciplinary board outcome options"""
    return db.query(DisciplinaryBoardOutcome).all()


# ============== WRITEUPS ==============
@router.get("/status-counts")
async def get_writeup_status_counts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get counts of writeups grouped by status (ignoring soft-deleted)."""
    from sqlalchemy import func
    rows = (
        db.query(Writeup.status, func.count())
        .filter(Writeup.is_deleted == False)  # noqa: E712
        .group_by(Writeup.status)
        .all()
    )
    return {status: count for status, count in rows}


@router.get("/", response_model=List[WriteupResponse])
async def list_writeups(
    youth_id: int = Query(None),
    status: str = Query(None),
    category_type: str = Query(None),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(200, ge=1, le=1000, description="Maximum number of records to return"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all writeups with optional filtering"""
    query = db.query(Writeup).filter(Writeup.is_deleted == False)  # noqa: E712
    
    if youth_id:
        query = query.filter(Writeup.youth_id == youth_id)
    if status:
        query = query.filter(Writeup.status == status)
    if category_type:
        query = query.join(OffenseCategory).filter(OffenseCategory.category_type == category_type)
    
    return query.order_by(Writeup.incident_date.desc()).offset(skip).limit(limit).all()


@router.get("/pending-dboard")
async def get_pending_dboard_writeups(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """
    Get all writeups pending disciplinary board review with youth names.
    Used for matching uploaded completed PDFs to existing writeup records.
    """
    from sqlalchemy.orm import joinedload
    from app.models.youth import Youth

    writeups = (
        db.query(Writeup)
        .options(joinedload(Writeup.youth), joinedload(Writeup.offense_category))
        .join(Youth, Writeup.youth_id == Youth.id, isouter=True)
        .filter(Writeup.status == WriteupStatus.PENDING_BOARD_REVIEW)
        .filter(Writeup.is_deleted == False)  # noqa: E712
        .order_by(Youth.last_name.asc(), Youth.first_name.asc(), Writeup.incident_date.desc())
        .all()
    )
    
    result = []
    for writeup in writeups:
        youth = writeup.youth
        youth_name = f"{youth.last_name}, {youth.first_name}" if youth else "Unknown"
        offense = writeup.offense_category
        offense_name = offense.category_name if offense else "Unknown"
        
        result.append({
            "id": writeup.id,
            "youth_id": writeup.youth_id,
            "youth_name": youth_name,
            "offense_category_name": offense_name,
            "incident_date": writeup.incident_date.isoformat() if writeup.incident_date else None,
            "incident_time": writeup.incident_time,
            "incident_location": writeup.incident_location,
            "status": writeup.status,
            "current_pdf": writeup.pdf_filename
        })
    
    return result


@router.get("/deferred-dboard")
async def get_deferred_dboard_writeups(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """
    Get all writeups deferred from the dboard upload process (missing PDF).
    """
    from sqlalchemy.orm import joinedload
    from app.models.youth import Youth

    writeups = (
        db.query(Writeup)
        .options(joinedload(Writeup.youth), joinedload(Writeup.offense_category))
        .join(Youth, Writeup.youth_id == Youth.id, isouter=True)
        .filter(Writeup.status == WriteupStatus.DEFERRED_MISSING_PDF)
        .filter(Writeup.is_deleted == False)  # noqa: E712
        .order_by(Youth.last_name.asc(), Youth.first_name.asc(), Writeup.incident_date.desc())
        .all()
    )

    result = []
    for writeup in writeups:
        youth = writeup.youth
        youth_name = f"{youth.last_name}, {youth.first_name}" if youth else "Unknown"
        offense = writeup.offense_category
        offense_name = offense.category_name if offense else "Unknown"

        result.append({
            "id": writeup.id,
            "youth_id": writeup.youth_id,
            "youth_name": youth_name,
            "offense_category_name": offense_name,
            "incident_date": writeup.incident_date.isoformat() if writeup.incident_date else None,
            "incident_time": writeup.incident_time,
            "incident_location": writeup.incident_location,
            "status": writeup.status,
            "current_pdf": writeup.pdf_filename,
        })

    return result


@router.post("/{writeup_id}/defer-dboard")
async def defer_dboard_writeup(writeup_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """
    Defer a Pending_Board_Review writeup so it moves out of the active pending list.
    Sets status to Deferred_Missing_PDF.
    """
    writeup = db.query(Writeup).filter(Writeup.id == writeup_id, Writeup.is_deleted == False).first()  # noqa: E712
    if not writeup:
        raise HTTPException(status_code=404, detail="Writeup not found")
    if writeup.status != WriteupStatus.PENDING_BOARD_REVIEW:
        raise HTTPException(status_code=400, detail="Only Pending_Board_Review writeups can be deferred")

    writeup.status = WriteupStatus.DEFERRED_MISSING_PDF
    from datetime import datetime, timezone
    writeup.date_modified = datetime.now(timezone.utc)
    db.commit()
    db.refresh(writeup)

    return {"message": "Writeup deferred", "writeup_id": writeup.id, "status": writeup.status}


@router.post("/{writeup_id}/restore-dboard")
async def restore_dboard_writeup(writeup_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """
    Restore a deferred writeup back to Pending_Board_Review.
    """
    writeup = db.query(Writeup).filter(Writeup.id == writeup_id, Writeup.is_deleted == False).first()  # noqa: E712
    if not writeup:
        raise HTTPException(status_code=404, detail="Writeup not found")
    if writeup.status != WriteupStatus.DEFERRED_MISSING_PDF:
        raise HTTPException(status_code=400, detail="Only deferred writeups can be restored")

    writeup.status = WriteupStatus.PENDING_BOARD_REVIEW
    from datetime import datetime, timezone
    writeup.date_modified = datetime.now(timezone.utc)
    db.commit()
    db.refresh(writeup)

    return {"message": "Writeup restored to pending", "writeup_id": writeup.id, "status": writeup.status}


@router.get("/{writeup_id}", response_model=WriteupDetail)
async def get_writeup(writeup_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get a specific writeup with full details"""
    writeup = db.query(Writeup).filter(Writeup.id == writeup_id, Writeup.is_deleted == False).first()  # noqa: E712
    if not writeup:
        raise HTTPException(status_code=404, detail="Writeup not found")
    return writeup


@router.post("/", response_model=WriteupResponse)
async def create_writeup(writeup: WriteupCreate, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """
    Create a new writeup with normalized offense category reference.
    """
    # Validate youth exists (if provided)
    if writeup.youth_id:
        if not db.query(Youth).filter(Youth.id == writeup.youth_id, Youth.is_deleted == False).first():  # noqa: E712
            raise HTTPException(status_code=400, detail="Youth not found")
    
    # Validate offense category exists (if provided)
    if writeup.offense_category_id:
        if not db.query(OffenseCategory).filter(OffenseCategory.id == writeup.offense_category_id).first():
            raise HTTPException(status_code=400, detail="Offense category not found")
    
    # Create writeup record
    db_writeup = Writeup(
        youth_id=writeup.youth_id,
        offense_category_id=writeup.offense_category_id,
        incident_date=writeup.incident_date,
        incident_time=writeup.incident_time,
        incident_location=writeup.incident_location,
        incident_description=writeup.incident_description,
        youth_statement=writeup.youth_statement,
        issuing_staff_id=writeup.issuing_staff_id,
        issuing_staff_name=writeup.issuing_staff_name,
        status=WriteupStatus.DRAFT
    )
    db.add(db_writeup)
    db.commit()
    db.refresh(db_writeup)
    
    return db_writeup


@router.put("/{writeup_id}", response_model=WriteupResponse)
async def update_writeup(writeup_id: int, writeup: WriteupUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Update a writeup"""
    db_writeup = db.query(Writeup).filter(Writeup.id == writeup_id, Writeup.is_deleted == False).first()  # noqa: E712
    if not db_writeup:
        raise HTTPException(status_code=404, detail="Writeup not found")
    
    update_data = writeup.model_dump(exclude_unset=True)
    
    # Validate foreign key references if being updated
    if "youth_id" in update_data and update_data["youth_id"]:
        youth = db.query(Youth).filter(Youth.id == update_data["youth_id"], Youth.is_deleted == False).first()  # noqa: E712
        if not youth:
            raise HTTPException(status_code=400, detail="Youth not found")
    
    if "offense_category_id" in update_data and update_data["offense_category_id"]:
        if not db.query(OffenseCategory).filter(OffenseCategory.id == update_data["offense_category_id"]).first():
            raise HTTPException(status_code=400, detail="Offense category not found")
    
    if "resident_response_id" in update_data and update_data["resident_response_id"]:
        if not db.query(ResidentResponse).filter(ResidentResponse.id == update_data["resident_response_id"]).first():
            raise HTTPException(status_code=400, detail="Resident response not found")
    
    if "board_outcome_id" in update_data and update_data["board_outcome_id"]:
        if not db.query(DisciplinaryBoardOutcome).filter(DisciplinaryBoardOutcome.id == update_data["board_outcome_id"]).first():
            raise HTTPException(status_code=400, detail="Board outcome not found")
    
    # Check if status is changing to Submitted or Pending_Board_Review
    # If so, rename the PDF file to Youth_LastName_FirstName_MMDDYYYY_HHMM.pdf
    old_status = db_writeup.status
    new_status = update_data.get("status", old_status)
    
    # Update fields first
    for field, value in update_data.items():
        setattr(db_writeup, field, value)
    
    should_rename_pdf = (
        new_status in [WriteupStatus.SUBMITTED, WriteupStatus.PENDING_BOARD_REVIEW] and
        old_status == WriteupStatus.DRAFT and
        db_writeup.pdf_filename and
        db_writeup.youth_id and
        db_writeup.incident_date
    )
    
    # Rename PDF if conditions are met
    if should_rename_pdf:
        try:
            # Get youth information
            youth = db.query(Youth).filter(Youth.id == db_writeup.youth_id).first()
            if youth:
                # Extract date and time
                incident_date_obj = db_writeup.incident_date
                
                # Get time - either from incident_time field or from incident_date datetime
                if db_writeup.incident_time:
                    incident_time = db_writeup.incident_time
                elif hasattr(incident_date_obj, 'hour'):
                    # incident_date is a datetime, extract time
                    incident_time = incident_date_obj.strftime("%H:%M")
                else:
                    # Default time if none available
                    incident_time = "00:00"
                
                # Generate new filename (auto-deduplicates against existing files)
                new_filename = PDFHandler.generate_pdf_filename(
                    youth_last_name=youth.last_name,
                    youth_first_name=youth.first_name,
                    incident_date=incident_date_obj,
                    incident_time=incident_time,
                    target_dir=str(PDFS_DIR)
                )
                
                # Get old and new paths
                old_path = PDFS_DIR / db_writeup.pdf_filename
                new_path = PDFS_DIR / new_filename
                
                # Rename the file
                if old_path.exists():
                    old_path.rename(new_path)
                db_writeup.pdf_filename = new_filename
        except Exception as e:
            # Log error but don't fail the update
            logger.warning(f"Failed to rename PDF: {str(e)}")
    
    db.commit()
    db.refresh(db_writeup)
    return db_writeup


@router.delete("/{writeup_id}")
async def delete_writeup(writeup_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Soft-delete a writeup"""
    db_writeup = db.query(Writeup).filter(Writeup.id == writeup_id, Writeup.is_deleted == False).first()  # noqa: E712
    if not db_writeup:
        raise HTTPException(status_code=404, detail="Writeup not found")
    
    db_writeup.soft_delete(current_user.id)
    db.commit()
    return {"message": "Writeup deleted successfully"}

