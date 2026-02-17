from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Visitation, Youth, ApprovedVisitor
from app.schemas import VisitationCreate, VisitationUpdate, VisitationResponse
from typing import List

router = APIRouter()


@router.get("/", response_model=List[VisitationResponse])
async def list_visitations(youth_id: int = None, db: Session = Depends(get_db)):
    """Get all visitations with optional youth filtering"""
    query = db.query(Visitation)
    
    if youth_id:
        query = query.filter(Visitation.youth_id == youth_id)
    
    return query.order_by(Visitation.visit_date.desc()).all()


@router.get("/{visitation_id}", response_model=VisitationResponse)
async def get_visitation(visitation_id: int, db: Session = Depends(get_db)):
    """Get a specific visitation"""
    visitation = db.query(Visitation).filter(Visitation.id == visitation_id).first()
    if not visitation:
        raise HTTPException(status_code=404, detail="Visitation not found")
    return visitation


@router.post("/", response_model=VisitationResponse)
async def create_visitation(visitation: VisitationCreate, db: Session = Depends(get_db)):
    """Create a new visitation record"""
    # Validate youth exists
    if not db.query(Youth).filter(Youth.id == visitation.youth_id).first():
        raise HTTPException(status_code=400, detail="Youth not found")
    
    # Validate approved visitor exists if provided
    if visitation.approved_visitor_id:
        visitor = db.query(ApprovedVisitor).filter(ApprovedVisitor.id == visitation.approved_visitor_id).first()
        if not visitor:
            raise HTTPException(status_code=400, detail="Approved visitor not found")
        if visitor.youth_id != visitation.youth_id:
            raise HTTPException(status_code=400, detail="Visitor is not approved for this youth")
    
    db_visitation = Visitation(**visitation.model_dump())
    db.add(db_visitation)
    db.commit()
    db.refresh(db_visitation)
    return db_visitation


@router.put("/{visitation_id}", response_model=VisitationResponse)
async def update_visitation(visitation_id: int, visitation: VisitationUpdate, db: Session = Depends(get_db)):
    """Update a visitation record"""
    db_visitation = db.query(Visitation).filter(Visitation.id == visitation_id).first()
    if not db_visitation:
        raise HTTPException(status_code=404, detail="Visitation not found")
    
    update_data = visitation.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_visitation, field, value)
    
    db.commit()
    db.refresh(db_visitation)
    return db_visitation


@router.delete("/{visitation_id}")
async def delete_visitation(visitation_id: int, db: Session = Depends(get_db)):
    """Delete a visitation record"""
    db_visitation = db.query(Visitation).filter(Visitation.id == visitation_id).first()
    if not db_visitation:
        raise HTTPException(status_code=404, detail="Visitation not found")
    
    db.delete(db_visitation)
    db.commit()
    return {"message": "Visitation deleted successfully"}
