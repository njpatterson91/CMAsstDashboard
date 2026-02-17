from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import Writeup, Youth, OffenseCategory, ResidentResponse, DisciplinaryBoardOutcome
from app.schemas import (
    WriteupCreate, WriteupUpdate, WriteupResponse, WriteupDetail,
    OffenseCategoryCreate, OffenseCategoryResponse,
    ResidentResponseCreate, ResidentResponseResponse,
    DisciplinaryBoardOutcomeCreate, DisciplinaryBoardOutcomeResponse
)
from typing import List, Optional
from pathlib import Path
import os
import shutil
from app.utils.pdf_handler import PDFHandler
from fastapi.responses import FileResponse
from datetime import datetime

router = APIRouter()

# Create data directory if it doesn't exist
# Use relative paths from app directory
_base_dir = Path(__file__).parent.parent.parent.parent
PDFS_DIR = Path(os.getenv("PDFS_DIR", _base_dir / "data" / "writeup_pdfs"))
TEMP_PDFS_DIR = Path(os.getenv("TEMP_PDFS_DIR", _base_dir / "data" / "temp_pdfs"))
PDFS_DIR.mkdir(parents=True, exist_ok=True)
TEMP_PDFS_DIR.mkdir(parents=True, exist_ok=True)


# ============== OFFENSE CATEGORIES ==============
@router.get("/offense-categories/", response_model=List[OffenseCategoryResponse])
async def get_offense_categories(category_type: str = Query(None), db: Session = Depends(get_db)):
    """Get all offense categories, optionally filtered by type"""
    query = db.query(OffenseCategory).filter(OffenseCategory.is_active == True).order_by(OffenseCategory.order)
    
    if category_type:
        query = query.filter(OffenseCategory.category_type == category_type)
    
    return query.all()


@router.post("/offense-categories/", response_model=OffenseCategoryResponse)
async def create_offense_category(category: OffenseCategoryCreate, db: Session = Depends(get_db)):
    """Create a new offense category"""
    db_category = OffenseCategory(**category.model_dump())
    db.add(db_category)
    try:
        db.commit()
        db.refresh(db_category)
        return db_category
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Error creating offense category: {str(e)}")


# ============== RESIDENT RESPONSES ==============
@router.get("/resident-responses/", response_model=List[ResidentResponseResponse])
async def get_resident_responses(db: Session = Depends(get_db)):
    """Get all resident response options"""
    return db.query(ResidentResponse).all()


# ============== DISCIPLINARY BOARD OUTCOMES ==============
@router.get("/board-outcomes/", response_model=List[DisciplinaryBoardOutcomeResponse])
async def get_board_outcomes(db: Session = Depends(get_db)):
    """Get all disciplinary board outcome options"""
    return db.query(DisciplinaryBoardOutcome).all()


# ============== WRITEUPS ==============
@router.get("/", response_model=List[WriteupResponse])
async def list_writeups(
    youth_id: int = Query(None),
    status: str = Query(None),
    category_type: str = Query(None),
    db: Session = Depends(get_db)
):
    """Get all writeups with optional filtering"""
    query = db.query(Writeup)
    
    if youth_id:
        query = query.filter(Writeup.youth_id == youth_id)
    if status:
        query = query.filter(Writeup.status == status)
    if category_type:
        query = query.join(OffenseCategory).filter(OffenseCategory.category_type == category_type)
    
    return query.order_by(Writeup.incident_date.desc()).all()


@router.get("/{writeup_id}", response_model=WriteupDetail)
async def get_writeup(writeup_id: int, db: Session = Depends(get_db)):
    """Get a specific writeup with full details"""
    writeup = db.query(Writeup).filter(Writeup.id == writeup_id).first()
    if not writeup:
        raise HTTPException(status_code=404, detail="Writeup not found")
    return writeup


@router.post("/", response_model=WriteupResponse)
async def create_writeup(writeup: WriteupCreate, db: Session = Depends(get_db)):
    """
    Create a new writeup with normalized offense category reference.
    """
    # Validate youth exists (if provided)
    if writeup.youth_id:
        if not db.query(Youth).filter(Youth.id == writeup.youth_id).first():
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
        status="Draft"
    )
    db.add(db_writeup)
    db.commit()
    db.refresh(db_writeup)
    
    return db_writeup


@router.put("/{writeup_id}", response_model=WriteupResponse)
async def update_writeup(writeup_id: int, writeup: WriteupUpdate, db: Session = Depends(get_db)):
    """Update a writeup"""
    db_writeup = db.query(Writeup).filter(Writeup.id == writeup_id).first()
    if not db_writeup:
        raise HTTPException(status_code=404, detail="Writeup not found")
    
    update_data = writeup.model_dump(exclude_unset=True)
    
    # Validate foreign key references if being updated
    if "youth_id" in update_data and update_data["youth_id"]:
        youth = db.query(Youth).filter(Youth.id == update_data["youth_id"]).first()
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
        new_status in ["Submitted", "Pending_Board_Review"] and
        old_status == "Draft" and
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
                
                # Generate new filename
                new_filename = PDFHandler.generate_pdf_filename(
                    youth_last_name=youth.last_name,
                    youth_first_name=youth.first_name,
                    incident_date=incident_date_obj,
                    incident_time=incident_time
                )
                
                # Get old and new paths
                old_path = PDFS_DIR / db_writeup.pdf_filename
                new_path = PDFS_DIR / new_filename
                
                # Rename the file if old file exists and new file doesn't
                if old_path.exists() and not new_path.exists():
                    old_path.rename(new_path)
                    db_writeup.pdf_filename = new_filename
                elif not old_path.exists():
                    # Old file doesn't exist, just update the filename in DB
                    db_writeup.pdf_filename = new_filename
        except Exception as e:
            # Log error but don't fail the update
            print(f"Warning: Failed to rename PDF: {str(e)}")
    
    db.commit()
    db.refresh(db_writeup)
    return db_writeup


@router.delete("/{writeup_id}")
async def delete_writeup(writeup_id: int, db: Session = Depends(get_db)):
    """Delete a writeup"""
    db_writeup = db.query(Writeup).filter(Writeup.id == writeup_id).first()
    if not db_writeup:
        raise HTTPException(status_code=404, detail="Writeup not found")
    
    db.delete(db_writeup)
    db.commit()
    return {"message": "Writeup deleted successfully"}


# ============== PDF HANDLING ==============
@router.post("/upload-pdf")
async def upload_pdf(file: UploadFile = File(...)):
    """
    Upload and validate a PDF file.
    """
    # Validate file type
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    
    # Save PDF temporarily
    temp_path = str(TEMP_PDFS_DIR / file.filename)
    try:
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save PDF: {str(e)}")
    
    # Validate PDF
    is_valid, error_msg, page_count = PDFHandler.validate_pdf(temp_path)
    if not is_valid:
        Path(temp_path).unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail=error_msg)
    
    return {
        "message": "PDF uploaded successfully",
        "filename": file.filename,
        "page_count": page_count,
        "status": "ready"
    }


@router.get("/preview/{temp_filename}")
async def get_pdf_preview(temp_filename: str):
    """
    Serve a temporary PDF file for preview.
    Only allows reading from temp_pdfs directory.
    """
    # Prevent directory traversal attacks
    if ".." in temp_filename or temp_filename.startswith("/"):
        raise HTTPException(status_code=400, detail="Invalid filename")
    
    pdf_path = TEMP_PDFS_DIR / temp_filename
    
    if not pdf_path.exists():
        raise HTTPException(status_code=404, detail="PDF not found")
    
    return FileResponse(
        path=pdf_path,
        media_type="application/pdf",
        filename=temp_filename
    )


@router.post("/split-pdf")
async def split_pdf(payload: dict, db: Session = Depends(get_db)):
    """
    Split a validated PDF into individual 2-page writeups.
    Creates a draft Writeup record for each 2-page chunk.
    
    Request: {"pdf_filename": "uploaded_file.pdf"}
    Response: Array of created Writeup objects
    """
    pdf_filename = payload.get("pdf_filename")
    
    if not pdf_filename:
        raise HTTPException(status_code=400, detail="pdf_filename is required")
    
    # Prevent directory traversal
    if ".." in pdf_filename or pdf_filename.startswith("/"):
        raise HTTPException(status_code=400, detail="Invalid filename")
    
    temp_pdf_path = TEMP_PDFS_DIR / pdf_filename
    
    if not temp_pdf_path.exists():
        raise HTTPException(status_code=404, detail="PDF not found in temporary storage")
    
    try:
        # Validate PDF
        is_valid, error_msg, page_count = PDFHandler.validate_pdf(str(temp_pdf_path))
        if not is_valid:
            raise HTTPException(status_code=400, detail=f"Invalid PDF: {error_msg}")
        
        print(f"✓ PDF validated: {page_count} pages")
        
        # Split PDF into physical files
        base_name = temp_pdf_path.stem  # filename without extension
        output_base_path = str(PDFS_DIR / f"{base_name}.pdf")
        
        print(f"Splitting PDF: {temp_pdf_path} -> {output_base_path}")
        
        success, split_error, chunk_filenames = PDFHandler.split_pdf_two_pages(
            str(temp_pdf_path),
            output_base_path
        )
        
        if not success:
            raise HTTPException(status_code=500, detail=f"Failed to split PDF: {split_error}")
        
        print(f"✓ PDF split into {len(chunk_filenames)} chunks: {chunk_filenames}")
        
        # Split PDF into individual writeups
        created_writeup_ids = []
        num_writeups = len(chunk_filenames)
        
        # For each 2-page chunk, create a writeup record
        for writeup_num, chunk_filename in enumerate(chunk_filenames, start=1):
            # Create draft writeup record with the actual chunk filename
            # Note: These are created as drafts without offense category assigned
            # The user will fill in details in the second tab
            new_writeup = Writeup(
                youth_id=None,  # Will be assigned in details form
                offense_category_id=None,  # Will be assigned in details form
                incident_date=datetime.utcnow(),
                incident_location="",  # Will be filled in form
                status="Draft",
                pdf_filename=chunk_filename
            )
            
            db.add(new_writeup)
            db.flush()  # Flush to get the ID
            created_writeup_ids.append(new_writeup.id)
        
        # Commit all writeups
        db.commit()
        
        # Fetch the created writeups by their IDs
        created_writeups = db.query(Writeup).filter(Writeup.id.in_(created_writeup_ids)).all()
        
        # Clean up temporary file
        temp_pdf_path.unlink(missing_ok=True)
        
        return {
            "message": f"Successfully split PDF into {num_writeups} writeup(s)",
            "writeup_count": num_writeups,
            "writeups": [WriteupResponse.from_orm(w) for w in created_writeups]
        }
        
    except HTTPException as e:
        raise e
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error splitting PDF: {str(e)}")


@router.get("/pdf/{writeup_id}")
async def get_writeup_pdf(writeup_id: int, db: Session = Depends(get_db)):
    """
    Serve the PDF file associated with a writeup.
    """
    writeup = db.query(Writeup).filter(Writeup.id == writeup_id).first()
    if not writeup:
        raise HTTPException(status_code=404, detail="Writeup not found")
    
    if not writeup.pdf_filename:
        raise HTTPException(status_code=404, detail="No PDF associated with this writeup")
    
    # Prevent directory traversal attacks
    if ".." in writeup.pdf_filename or writeup.pdf_filename.startswith("/"):
        raise HTTPException(status_code=400, detail="Invalid filename")
    
    pdf_path = PDFS_DIR / writeup.pdf_filename
    
    if not pdf_path.exists():
        raise HTTPException(status_code=404, detail="PDF file not found")
    
    return FileResponse(
        path=pdf_path,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"inline; filename={writeup.pdf_filename}",
            "Cache-Control": "public, max-age=3600"
        }
    )


# ============== POINT TOTALS ==============
@router.get("/point-totals/")
async def get_point_totals(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    include_draft: bool = Query(True),
    include_pending: bool = Query(True),
    security_level: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """
    Get point totals for all youth in date range.
    
    Args:
        start_date: Start date (YYYY-MM-DD)
        end_date: End date (YYYY-MM-DD)
        include_draft: Include writeups with status 'Draft'
        include_pending: Include writeups with status 'Pending_Board_Review'
        security_level: Filter by youth security level ('Staff Secure', 'Hardware Secure')
    
    Returns:
        List of youth with their point totals, sorted alphabetically
    """
    # Build statuses to include
    statuses = []
    if include_draft:
        statuses.append("Draft")
    if include_pending:
        statuses.append("Pending_Board_Review")
    # Always include Submitted and Closed
    statuses.extend(["Submitted", "Closed"])
    
    # Base query: join Youth, Writeup, OffenseCategory
    query = db.query(
        Youth.id,
        Youth.first_name,
        Youth.last_name,
        Youth.security_level,
        func.sum(OffenseCategory.points).label("total_points")
    ).join(
        Writeup, Youth.id == Writeup.youth_id
    ).join(
        OffenseCategory, Writeup.offense_category_id == OffenseCategory.id
    )
    
    # Filter by status
    query = query.filter(Writeup.status.in_(statuses))
    
    # Filter by date range if provided
    if start_date:
        try:
            start_dt = datetime.strptime(start_date, "%Y-%m-%d")
            query = query.filter(Writeup.incident_date >= start_dt)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid start_date format. Use YYYY-MM-DD")
    
    if end_date:
        try:
            end_dt = datetime.strptime(end_date, "%Y-%m-%d")
            # Include the entire end date (set to end of day)
            end_dt = end_dt.replace(hour=23, minute=59, second=59)
            query = query.filter(Writeup.incident_date <= end_dt)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid end_date format. Use YYYY-MM-DD")
    
    # Filter by security level if provided
    if security_level:
        query = query.filter(Youth.security_level == security_level)
    
    # Group by youth and order alphabetically
    query = query.group_by(Youth.id, Youth.first_name, Youth.last_name, Youth.security_level)
    query = query.order_by(Youth.last_name, Youth.first_name)
    
    results = query.all()
    
    # Format results
    point_totals = [
        {
            "youth_id": row.id,
            "first_name": row.first_name,
            "last_name": row.last_name,
            "full_name": f"{row.last_name}, {row.first_name}",
            "security_level": row.security_level,
            "total_points": int(row.total_points or 0)
        }
        for row in results
    ]
    
    return point_totals

