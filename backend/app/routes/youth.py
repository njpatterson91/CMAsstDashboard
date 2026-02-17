from fastapi import APIRouter, Depends, HTTPException, status, File, UploadFile
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Youth, Staff, JSW
from app.schemas import YouthCreate, YouthUpdate, YouthResponse, YouthDetail
from typing import List
import os
import shutil
from pathlib import Path

router = APIRouter()

# Create data directory if it doesn't exist
# Use relative path from app directory
_base_dir = Path(__file__).parent.parent.parent.parent
PHOTOS_DIR = Path(os.getenv("PHOTOS_DIR", _base_dir / "data" / "photos"))
PHOTOS_DIR.mkdir(parents=True, exist_ok=True)


@router.get("/", response_model=List[YouthResponse])
async def list_youth(db: Session = Depends(get_db)):
    """Get all youth"""
    youth = db.query(Youth).all()
    return youth


@router.get("/{youth_id}", response_model=YouthDetail)
async def get_youth(youth_id: int, db: Session = Depends(get_db)):
    """Get a specific youth by ID"""
    youth = db.query(Youth).filter(Youth.id == youth_id).first()
    if not youth:
        raise HTTPException(status_code=404, detail="Youth not found")
    return youth


@router.post("/", response_model=YouthResponse)
async def create_youth(youth: YouthCreate, db: Session = Depends(get_db)):
    """Create a new youth record"""
    # Validate foreign keys
    if youth.jsw_id and not db.query(JSW).filter(JSW.id == youth.jsw_id).first():
        raise HTTPException(status_code=400, detail="JSW not found")
    if youth.case_manager_id and not db.query(Staff).filter(Staff.id == youth.case_manager_id).first():
        raise HTTPException(status_code=400, detail="Case manager not found")
    if youth.therapist_id and not db.query(Staff).filter(Staff.id == youth.therapist_id).first():
        raise HTTPException(status_code=400, detail="Therapist not found")
    
    db_youth = Youth(**youth.model_dump())
    db.add(db_youth)
    db.commit()
    db.refresh(db_youth)
    return db_youth


@router.put("/{youth_id}", response_model=YouthResponse)
async def update_youth(youth_id: int, youth: YouthUpdate, db: Session = Depends(get_db)):
    """Update a youth record"""
    db_youth = db.query(Youth).filter(Youth.id == youth_id).first()
    if not db_youth:
        raise HTTPException(status_code=404, detail="Youth not found")
    
    # Validate foreign keys if being updated
    update_data = youth.model_dump(exclude_unset=True)
    if "jsw_id" in update_data and update_data["jsw_id"] and not db.query(JSW).filter(JSW.id == update_data["jsw_id"]).first():
        raise HTTPException(status_code=400, detail="JSW not found")
    if "case_manager_id" in update_data and update_data["case_manager_id"] and not db.query(Staff).filter(Staff.id == update_data["case_manager_id"]).first():
        raise HTTPException(status_code=400, detail="Case manager not found")
    if "therapist_id" in update_data and update_data["therapist_id"] and not db.query(Staff).filter(Staff.id == update_data["therapist_id"]).first():
        raise HTTPException(status_code=400, detail="Therapist not found")
    
    for field, value in update_data.items():
        setattr(db_youth, field, value)
    
    db.commit()
    db.refresh(db_youth)
    return db_youth


@router.delete("/{youth_id}")
async def delete_youth(youth_id: int, db: Session = Depends(get_db)):
    """Delete a youth record"""
    db_youth = db.query(Youth).filter(Youth.id == youth_id).first()
    if not db_youth:
        raise HTTPException(status_code=404, detail="Youth not found")
    
    # Delete associated photo if it exists
    if db_youth.photo_path and os.path.exists(db_youth.photo_path):
        os.remove(db_youth.photo_path)
    
    db.delete(db_youth)
    db.commit()
    return {"message": "Youth deleted successfully"}


@router.post("/{youth_id}/photo")
async def upload_photo(youth_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Upload a photo for a youth"""
    db_youth = db.query(Youth).filter(Youth.id == youth_id).first()
    if not db_youth:
        raise HTTPException(status_code=404, detail="Youth not found")
    
    # Validate file type
    allowed_types = ["image/jpeg", "image/png", "image/gif"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Invalid file type. Only JPEG, PNG, and GIF are allowed.")
    
    # Delete old photo if it exists
    if db_youth.photo_path and os.path.exists(db_youth.photo_path):
        os.remove(db_youth.photo_path)
    
    # Save new photo
    file_extension = file.filename.split(".")[-1]
    filename = f"youth_{youth_id}.{file_extension}"
    filepath = PHOTOS_DIR / filename
    
    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    db_youth.photo_path = str(filepath)
    db.commit()
    db.refresh(db_youth)
    
    return {"message": "Photo uploaded successfully", "photo_path": str(filepath)}


@router.get("/{youth_id}/photo")
async def get_photo(youth_id: int, db: Session = Depends(get_db)):
    """Get photo path for a youth"""
    db_youth = db.query(Youth).filter(Youth.id == youth_id).first()
    if not db_youth:
        raise HTTPException(status_code=404, detail="Youth not found")
    
    if not db_youth.photo_path:
        raise HTTPException(status_code=404, detail="No photo found for this youth")
    
    return {"photo_path": db_youth.photo_path}
