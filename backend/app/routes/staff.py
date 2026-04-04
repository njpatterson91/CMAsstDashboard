from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.utils.auth import get_current_user
from app.models.user import User
from app.schemas import (
    StaffCreate, StaffUpdate, StaffResponse,
    JSWCreate, JSWUpdate, JSWResponse,
    ContractorCreate, ContractorUpdate, ContractorResponse,
)
from app.services import StaffService, JSWService, ContractorService
from typing import List

router = APIRouter()


# ============== STAFF ROUTES ==============

@router.get("/", response_model=List[StaffResponse])
async def list_staff(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get all staff members"""
    return StaffService.list(db)


@router.post("/", response_model=StaffResponse)
async def create_staff(staff: StaffCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Create a new staff member"""
    return StaffService.create(db, staff)


@router.get("/position/{position}", response_model=List[StaffResponse])
async def get_staff_by_position(position: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get all staff members with a specific position"""
    return StaffService.get_by_position(db, position)


# ============== JSW ROUTES ==============

@router.get("/jsw", response_model=List[JSWResponse])
async def list_jsw(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get all JSW (Juvenile Services Workers)"""
    return JSWService.list(db)


@router.post("/jsw", response_model=JSWResponse)
async def create_jsw(jsw: JSWCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Create a new JSW"""
    return JSWService.create(db, jsw)


@router.get("/jsw/{jsw_id}", response_model=JSWResponse)
async def get_jsw(jsw_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get a specific JSW"""
    return JSWService.get_or_404(db, jsw_id, label="JSW")


@router.put("/jsw/{jsw_id}", response_model=JSWResponse)
async def update_jsw(jsw_id: int, jsw: JSWUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Update a JSW"""
    return JSWService.update(db, jsw_id, jsw)


@router.delete("/jsw/{jsw_id}")
async def delete_jsw(jsw_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Delete a JSW"""
    JSWService.delete(db, jsw_id)
    return {"message": "JSW deleted successfully"}


# ============== CONTRACTOR ROUTES ==============

@router.get("/contractors", response_model=List[ContractorResponse])
async def list_contractors(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get all contractors"""
    return ContractorService.list(db)


@router.post("/contractors", response_model=ContractorResponse)
async def create_contractor(contractor: ContractorCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Create a new contractor"""
    return ContractorService.create(db, contractor)


@router.get("/contractors/{contractor_id}", response_model=ContractorResponse)
async def get_contractor(contractor_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get a specific contractor"""
    return ContractorService.get_or_404(db, contractor_id, label="Contractor")


@router.put("/contractors/{contractor_id}", response_model=ContractorResponse)
async def update_contractor(contractor_id: int, contractor: ContractorUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Update a contractor"""
    return ContractorService.update(db, contractor_id, contractor)


@router.delete("/contractors/{contractor_id}")
async def delete_contractor(contractor_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Delete a contractor"""
    ContractorService.delete(db, contractor_id)
    return {"message": "Contractor deleted successfully"}


# ============== STAFF BY ID ROUTES (must be last) ==============

@router.get("/{staff_id}", response_model=StaffResponse)
async def get_staff(staff_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get a specific staff member"""
    return StaffService.get_or_404(db, staff_id, label="Staff")


@router.put("/{staff_id}", response_model=StaffResponse)
async def update_staff(staff_id: int, staff: StaffUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Update a staff member"""
    return StaffService.update(db, staff_id, staff)


@router.delete("/{staff_id}")
async def delete_staff(staff_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Delete a staff member"""
    StaffService.delete(db, staff_id)
    return {"message": "Staff deleted successfully"}
