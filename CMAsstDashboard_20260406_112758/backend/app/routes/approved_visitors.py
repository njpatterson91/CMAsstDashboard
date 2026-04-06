from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from app.database import get_db
from app.utils.auth import get_current_user, require_role
from app.models.user import User
from app.models import ApprovedVisitor, Youth, Staff, ApprovedVisitorStatus
from app.schemas import ApprovedVisitorCreate, ApprovedVisitorUpdate, ApprovedVisitorResponse
from app.services import ApprovedVisitorService
from typing import List, Optional
from datetime import datetime

router = APIRouter()


@router.get("/", response_model=List[ApprovedVisitorResponse])
async def list_approved_visitors(youth_id: int = None, is_active: bool = None, status: str = None, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get all approved visitors with optional filtering"""
    query = db.query(ApprovedVisitor).filter(ApprovedVisitor.is_deleted == False)  # noqa: E712
    
    if youth_id:
        query = query.filter(ApprovedVisitor.youth_id == youth_id)
    
    if is_active is not None:
        query = query.filter(ApprovedVisitor.is_active == is_active)
    
    if status:
        query = query.filter(ApprovedVisitor.status == status)
    
    return query.order_by(ApprovedVisitor.last_name, ApprovedVisitor.first_name).all()


@router.get("/{visitor_id}", response_model=ApprovedVisitorResponse)
async def get_approved_visitor(visitor_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get a specific approved visitor"""
    visitor = db.query(ApprovedVisitor).filter(ApprovedVisitor.id == visitor_id, ApprovedVisitor.is_deleted == False).first()  # noqa: E712
    if not visitor:
        raise HTTPException(status_code=404, detail="Approved visitor not found")
    return visitor


@router.post("/", response_model=ApprovedVisitorResponse)
async def create_approved_visitor(visitor: ApprovedVisitorCreate, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Create a new approved visitor"""
    # Validate youth exists
    if not db.query(Youth).filter(Youth.id == visitor.youth_id, Youth.is_deleted == False).first():  # noqa: E712
        raise HTTPException(status_code=400, detail="Youth not found")
    
    # Check if visitor already exists for this youth
    existing = db.query(ApprovedVisitor).filter(
        ApprovedVisitor.youth_id == visitor.youth_id,
        ApprovedVisitor.first_name == visitor.first_name,
        ApprovedVisitor.last_name == visitor.last_name,
        ApprovedVisitor.is_deleted == False,  # noqa: E712
    ).first()
    
    if existing:
        raise HTTPException(status_code=400, detail="This visitor is already approved for this youth")
    
    db_visitor = ApprovedVisitor(**visitor.model_dump())
    db.add(db_visitor)
    db.commit()
    db.refresh(db_visitor)
    return db_visitor


@router.put("/{visitor_id}", response_model=ApprovedVisitorResponse)
async def update_approved_visitor(visitor_id: int, visitor: ApprovedVisitorUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Update an approved visitor"""
    return ApprovedVisitorService.update(db, visitor_id, visitor)


@router.delete("/{visitor_id}")
async def delete_approved_visitor(visitor_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Delete an approved visitor"""
    ApprovedVisitorService.delete(db, visitor_id)
    return {"message": "Approved visitor deleted successfully"}


@router.post("/{visitor_id}/approve")
async def approve_visitor(visitor_id: int, approved_by_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Approve a pending visitor"""
    if not db.query(Staff).filter(Staff.id == approved_by_id, Staff.is_deleted == False).first():  # noqa: E712
        raise HTTPException(status_code=400, detail="Approving staff member not found")
    visitor = ApprovedVisitorService.approve(db, visitor_id, approved_by_id)
    return {"message": "Visitor approved successfully", "visitor": visitor}


@router.post("/{visitor_id}/reject")
async def reject_visitor(visitor_id: int, rejected_by_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Reject a pending visitor"""
    if not db.query(Staff).filter(Staff.id == rejected_by_id, Staff.is_deleted == False).first():  # noqa: E712
        raise HTTPException(status_code=400, detail="Rejecting staff member not found")
    visitor = ApprovedVisitorService.reject(db, visitor_id, rejected_by_id)
    return {"message": "Visitor rejected successfully", "visitor": visitor}


@router.get("/youth-with-staff/list")
async def get_youth_with_staff(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get all youth with their JSW, case manager, and therapist info"""
    youth_list = db.query(Youth).filter(Youth.is_deleted == False).options(  # noqa: E712
        joinedload(Youth.jsw),
        joinedload(Youth.case_manager),
        joinedload(Youth.therapist)
    ).order_by(Youth.last_name, Youth.first_name).all()
    
    result = []
    for youth in youth_list:
        result.append({
            "id": youth.id,
            "first_name": youth.first_name,
            "last_name": youth.last_name,
            "jsw": {
                "id": youth.jsw.id if youth.jsw else None,
                "first_name": youth.jsw.first_name if youth.jsw else None,
                "last_name": youth.jsw.last_name if youth.jsw else None,
            } if youth.jsw else None,
            "case_manager": {
                "id": youth.case_manager.id if youth.case_manager else None,
                "first_name": youth.case_manager.first_name if youth.case_manager else None,
                "last_name": youth.case_manager.last_name if youth.case_manager else None,
            } if youth.case_manager else None,
            "therapist": {
                "id": youth.therapist.id if youth.therapist else None,
                "first_name": youth.therapist.first_name if youth.therapist else None,
                "last_name": youth.therapist.last_name if youth.therapist else None,
            } if youth.therapist else None,
        })
    
    return result
