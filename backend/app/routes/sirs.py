from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import SIR, Youth
from app.schemas import SIRCreate, SIRUpdate, SIRResponse
from typing import List

router = APIRouter()


@router.get("/", response_model=List[SIRResponse])
async def list_sirs(youth_id: int = None, status: str = None, db: Session = Depends(get_db)):
    """Get all SIRs with optional filtering"""
    query = db.query(SIR)
    
    if youth_id:
        query = query.filter(SIR.youth_id == youth_id)
    if status:
        query = query.filter(SIR.status == status)
    
    return query.all()


@router.get("/{sir_id}", response_model=SIRResponse)
async def get_sir(sir_id: int, db: Session = Depends(get_db)):
    """Get a specific SIR"""
    sir = db.query(SIR).filter(SIR.id == sir_id).first()
    if not sir:
        raise HTTPException(status_code=404, detail="SIR not found")
    return sir


@router.post("/", response_model=SIRResponse)
async def create_sir(sir: SIRCreate, db: Session = Depends(get_db)):
    """Create a new SIR (Significant Incident Report)"""
    # Validate youth exists
    if not db.query(Youth).filter(Youth.id == sir.youth_id).first():
        raise HTTPException(status_code=400, detail="Youth not found")
    
    db_sir = SIR(**sir.model_dump())
    db.add(db_sir)
    db.commit()
    db.refresh(db_sir)
    return db_sir


@router.put("/{sir_id}", response_model=SIRResponse)
async def update_sir(sir_id: int, sir: SIRUpdate, db: Session = Depends(get_db)):
    """Update a SIR"""
    db_sir = db.query(SIR).filter(SIR.id == sir_id).first()
    if not db_sir:
        raise HTTPException(status_code=404, detail="SIR not found")
    
    update_data = sir.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_sir, field, value)
    
    db.commit()
    db.refresh(db_sir)
    return db_sir


@router.delete("/{sir_id}")
async def delete_sir(sir_id: int, db: Session = Depends(get_db)):
    """Delete a SIR"""
    db_sir = db.query(SIR).filter(SIR.id == sir_id).first()
    if not db_sir:
        raise HTTPException(status_code=404, detail="SIR not found")
    
    db.delete(db_sir)
    db.commit()
    return {"message": "SIR deleted successfully"}
