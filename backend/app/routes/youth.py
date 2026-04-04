from fastapi import APIRouter, Depends, HTTPException, status, File, UploadFile, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.utils.auth import get_current_user, require_role
from app.models.user import User
from app.schemas import YouthCreate, YouthUpdate, YouthResponse, YouthDetail
from app.services import YouthService
from app.config import PHOTOS_DIR
from typing import List, Dict, Any

router = APIRouter()

# Ensure photos directory exists
PHOTOS_DIR.mkdir(parents=True, exist_ok=True)


@router.get("/", response_model=List[YouthResponse])
async def list_youth(
    include_dismissed: bool = Query(False, description="Include dismissed youth in results"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(200, ge=1, le=1000, description="Maximum number of records to return"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all youth. By default only returns active youth (status=0)."""
    return YouthService.list_youth(db, include_dismissed=include_dismissed, skip=skip, limit=limit)


@router.get("/{youth_id}", response_model=YouthDetail)
async def get_youth(youth_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get a specific youth by ID"""
    return YouthService.get_or_404(db, youth_id, label="Youth")


@router.post("/", response_model=YouthResponse)
async def create_youth(youth: YouthCreate, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Create a new youth record"""
    return YouthService.create_youth(db, youth)


@router.put("/{youth_id}", response_model=YouthResponse)
async def update_youth(youth_id: int, youth: YouthUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Update a youth record"""
    return YouthService.update_youth(db, youth_id, youth)


@router.delete("/{youth_id}")
async def delete_youth(youth_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Delete a youth record"""
    YouthService.delete_youth(db, youth_id)
    return {"message": "Youth deleted successfully"}


@router.post("/{youth_id}/photo")
async def upload_photo(youth_id: int, file: UploadFile = File(...), db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Upload a photo for a youth"""
    return await YouthService.upload_photo(db, youth_id, file)


@router.get("/{youth_id}/photo")
async def get_photo(youth_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get photo path for a youth"""
    youth = YouthService.get_or_404(db, youth_id, label="Youth")
    if not youth.photo_path:
        raise HTTPException(status_code=404, detail="No photo found for this youth")
    return {"photo_path": youth.photo_path}


@router.get("/{youth_id}/phase-records")
async def get_youth_phase_records(youth_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)) -> List[Dict[str, Any]]:
    """Get all phase records for a youth"""
    return YouthService.get_phase_records(db, youth_id)


@router.get("/{youth_id}/profile")
async def get_youth_profile(youth_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)) -> Dict[str, Any]:
    """Get comprehensive youth profile with all related data"""
    return YouthService.get_profile(db, youth_id)


@router.get("/{youth_id}/weekly-points")
async def get_youth_weekly_points(
    youth_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    """Get writeup points per phase week (Mon-Sun) for a youth."""
    return YouthService.get_weekly_points(db, youth_id)
