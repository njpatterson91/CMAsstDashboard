from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Staff, JSW, Contractor
from app.schemas import StaffCreate, StaffUpdate, StaffResponse, JSWCreate, JSWUpdate, JSWResponse, ContractorCreate, ContractorUpdate, ContractorResponse
from typing import List

router = APIRouter()


# ============== STAFF ROUTES ==============

@router.get("/", response_model=List[StaffResponse])
async def list_staff(db: Session = Depends(get_db)):
    """Get all staff members"""
    staff = db.query(Staff).all()
    return staff


@router.post("/", response_model=StaffResponse)
async def create_staff(staff: StaffCreate, db: Session = Depends(get_db)):
    """Create a new staff member"""
    db_staff = Staff(**staff.model_dump())
    db.add(db_staff)
    db.commit()
    db.refresh(db_staff)
    return db_staff


@router.get("/position/{position}", response_model=List[StaffResponse])
async def get_staff_by_position(position: str, db: Session = Depends(get_db)):
    """Get all staff members with a specific position"""
    staff = db.query(Staff).filter(Staff.position == position).all()
    return staff


# ============== JSW ROUTES ==============

@router.get("/jsw", response_model=List[JSWResponse])
async def list_jsw(db: Session = Depends(get_db)):
    """Get all JSW (Juvenile Services Workers)"""
    jsw = db.query(JSW).all()
    return jsw


@router.post("/jsw", response_model=JSWResponse)
async def create_jsw(jsw: JSWCreate, db: Session = Depends(get_db)):
    """Create a new JSW"""
    db_jsw = JSW(**jsw.model_dump())
    db.add(db_jsw)
    db.commit()
    db.refresh(db_jsw)
    return db_jsw


@router.get("/jsw/{jsw_id}", response_model=JSWResponse)
async def get_jsw(jsw_id: int, db: Session = Depends(get_db)):
    """Get a specific JSW"""
    jsw = db.query(JSW).filter(JSW.id == jsw_id).first()
    if not jsw:
        raise HTTPException(status_code=404, detail="JSW not found")
    return jsw


@router.put("/jsw/{jsw_id}", response_model=JSWResponse)
async def update_jsw(jsw_id: int, jsw: JSWUpdate, db: Session = Depends(get_db)):
    """Update a JSW"""
    db_jsw = db.query(JSW).filter(JSW.id == jsw_id).first()
    if not db_jsw:
        raise HTTPException(status_code=404, detail="JSW not found")
    
    update_data = jsw.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_jsw, field, value)
    
    db.commit()
    db.refresh(db_jsw)
    return db_jsw


@router.delete("/jsw/{jsw_id}")
async def delete_jsw(jsw_id: int, db: Session = Depends(get_db)):
    """Delete a JSW"""
    db_jsw = db.query(JSW).filter(JSW.id == jsw_id).first()
    if not db_jsw:
        raise HTTPException(status_code=404, detail="JSW not found")
    
    db.delete(db_jsw)
    db.commit()
    return {"message": "JSW deleted successfully"}


# ============== CONTRACTOR ROUTES ==============

@router.get("/contractors", response_model=List[ContractorResponse])
async def list_contractors(db: Session = Depends(get_db)):
    """Get all contractors"""
    contractors = db.query(Contractor).all()
    return contractors


@router.post("/contractors", response_model=ContractorResponse)
async def create_contractor(contractor: ContractorCreate, db: Session = Depends(get_db)):
    """Create a new contractor"""
    db_contractor = Contractor(**contractor.model_dump())
    db.add(db_contractor)
    db.commit()
    db.refresh(db_contractor)
    return db_contractor


@router.get("/contractors/{contractor_id}", response_model=ContractorResponse)
async def get_contractor(contractor_id: int, db: Session = Depends(get_db)):
    """Get a specific contractor"""
    contractor = db.query(Contractor).filter(Contractor.id == contractor_id).first()
    if not contractor:
        raise HTTPException(status_code=404, detail="Contractor not found")
    return contractor


@router.put("/contractors/{contractor_id}", response_model=ContractorResponse)
async def update_contractor(contractor_id: int, contractor: ContractorUpdate, db: Session = Depends(get_db)):
    """Update a contractor"""
    db_contractor = db.query(Contractor).filter(Contractor.id == contractor_id).first()
    if not db_contractor:
        raise HTTPException(status_code=404, detail="Contractor not found")
    
    update_data = contractor.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_contractor, field, value)
    
    db.commit()
    db.refresh(db_contractor)
    return db_contractor


@router.delete("/contractors/{contractor_id}")
async def delete_contractor(contractor_id: int, db: Session = Depends(get_db)):
    """Delete a contractor"""
    db_contractor = db.query(Contractor).filter(Contractor.id == contractor_id).first()
    if not db_contractor:
        raise HTTPException(status_code=404, detail="Contractor not found")
    
    db.delete(db_contractor)
    db.commit()
    return {"message": "Contractor deleted successfully"}


# ============== STAFF BY ID ROUTES (must be last) ==============

@router.get("/{staff_id}", response_model=StaffResponse)
async def get_staff(staff_id: int, db: Session = Depends(get_db)):
    """Get a specific staff member"""
    staff = db.query(Staff).filter(Staff.id == staff_id).first()
    if not staff:
        raise HTTPException(status_code=404, detail="Staff not found")
    return staff


@router.put("/{staff_id}", response_model=StaffResponse)
async def update_staff(staff_id: int, staff: StaffUpdate, db: Session = Depends(get_db)):
    """Update a staff member"""
    db_staff = db.query(Staff).filter(Staff.id == staff_id).first()
    if not db_staff:
        raise HTTPException(status_code=404, detail="Staff not found")
    
    update_data = staff.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_staff, field, value)
    
    db.commit()
    db.refresh(db_staff)
    return db_staff


@router.delete("/{staff_id}")
async def delete_staff(staff_id: int, db: Session = Depends(get_db)):
    """Delete a staff member"""
    db_staff = db.query(Staff).filter(Staff.id == staff_id).first()
    if not db_staff:
        raise HTTPException(status_code=404, detail="Staff not found")
    
    db.delete(db_staff)
    db.commit()
    return {"message": "Staff deleted successfully"}
