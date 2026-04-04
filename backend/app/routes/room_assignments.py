from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import logging
from app.database import get_db
from app.utils.auth import get_current_user, require_role
from app.models.user import User
from app.models import RoomAssignment, Youth, DORM_CONFIG, DormName
from app.schemas import (RoomAssignmentCreate, RoomAssignmentUpdate, RoomAssignmentResponse,
                         RoomAssignmentHistoryResponse)
from app.utils.dorm_pdf_generator import generate_dorm_assignments_pdf
from typing import List, Optional
from datetime import datetime, timezone
from io import BytesIO

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/", response_model=List[RoomAssignmentResponse])
async def list_room_assignments(
    dorm: Optional[str] = None,
    youth_id: Optional[int] = None,
    active_only: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all room assignments with optional filtering. By default, only returns active assignments."""
    query = db.query(RoomAssignment)
    
    if active_only:
        query = query.filter(RoomAssignment.is_active == True)
    
    if dorm:
        query = query.filter(RoomAssignment.dorm == dorm)
    if youth_id:
        query = query.filter(RoomAssignment.youth_id == youth_id)
    
    return query.order_by(RoomAssignment.assignment_date.desc()).all()


@router.get("/{assignment_id}", response_model=RoomAssignmentResponse)
async def get_room_assignment(assignment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get a specific room assignment"""
    assignment = db.query(RoomAssignment).filter(RoomAssignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Room assignment not found")
    return assignment


@router.get("/youth/{youth_id}/history", response_model=RoomAssignmentHistoryResponse)
async def get_youth_assignment_history(youth_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get complete assignment history for a specific youth"""
    # Validate youth exists
    youth = db.query(Youth).filter(Youth.id == youth_id, Youth.is_deleted == False).first()  # noqa: E712
    if not youth:
        raise HTTPException(status_code=404, detail="Youth not found")
    
    # Get all assignments for this youth, ordered by assignment date (newest first)
    all_assignments = db.query(RoomAssignment).filter(
        RoomAssignment.youth_id == youth_id
    ).order_by(RoomAssignment.assignment_date.desc()).all()
    
    # Get current active assignment
    current = next((a for a in all_assignments if a.is_active), None)
    
    # Calculate total moves (number of historical assignments)
    historical = [a for a in all_assignments if not a.is_active]
    
    return {
        "youth_id": youth_id,
        "youth_name": f"{youth.first_name} {youth.last_name}",
        "current_assignment": current,
        "history": historical,
        "total_moves": len(historical)
    }


@router.post("/", response_model=RoomAssignmentResponse)
async def create_room_assignment(assignment: RoomAssignmentCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Create a new room assignment. If youth already has an active assignment, it will be deactivated."""
    # Validate youth exists
    if not db.query(Youth).filter(Youth.id == assignment.youth_id, Youth.is_deleted == False).first():  # noqa: E712
        raise HTTPException(status_code=400, detail="Youth not found")
    
    # Check if youth has an active assignment
    existing = db.query(RoomAssignment).filter(
        RoomAssignment.youth_id == assignment.youth_id,
        RoomAssignment.is_active == True
    ).first()
    
    # If there's an existing active assignment, deactivate it
    if existing:
        existing.is_active = False
        existing.end_date = datetime.now(timezone.utc)
        db.add(existing)
    
    # Create new assignment
    db_assignment = RoomAssignment(**assignment.model_dump())
    db_assignment.is_active = True
    db_assignment.assignment_date = datetime.now(timezone.utc)
    db.add(db_assignment)
    db.commit()
    db.refresh(db_assignment)
    return db_assignment


@router.put("/{assignment_id}", response_model=RoomAssignmentResponse)
async def update_room_assignment(assignment_id: int, assignment: RoomAssignmentUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Update a room assignment (move a youth to different room)
    
    This creates a new assignment record and deactivates the old one to maintain history.
    """
    old_assignment = db.query(RoomAssignment).filter(RoomAssignment.id == assignment_id).first()
    if not old_assignment:
        raise HTTPException(status_code=404, detail="Room assignment not found")
    
    # Deactivate the old assignment
    old_assignment.is_active = False
    old_assignment.end_date = datetime.now(timezone.utc)
    db.add(old_assignment)
    
    # Create new assignment with updated values
    update_data = assignment.model_dump(exclude_unset=True)
    new_assignment = RoomAssignment(
        youth_id=old_assignment.youth_id,
        dorm=update_data.get('dorm', old_assignment.dorm),
        pod=update_data.get('pod', old_assignment.pod),
        room_number=update_data.get('room_number', old_assignment.room_number),
        notes=update_data.get('notes'),
        assignment_date=datetime.now(timezone.utc),
        is_active=True
    )
    db.add(new_assignment)
    db.commit()
    db.refresh(new_assignment)
    return new_assignment


@router.delete("/{assignment_id}")
async def delete_room_assignment(assignment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Deactivate a room assignment (unassign youth from room) while preserving history"""
    db_assignment = db.query(RoomAssignment).filter(RoomAssignment.id == assignment_id).first()
    if not db_assignment:
        raise HTTPException(status_code=404, detail="Room assignment not found")
    
    # Deactivate instead of deleting to preserve history
    db_assignment.is_active = False
    db_assignment.end_date = datetime.now(timezone.utc)
    db.add(db_assignment)
    db.commit()
    return {"message": "Room assignment deactivated successfully"}


@router.post("/clear-all")
async def clear_all_room_assignments(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Deactivate all active room assignments (preserves history)"""
    now = datetime.now(timezone.utc)
    active = db.query(RoomAssignment).filter(RoomAssignment.is_active == True).all()
    count = len(active)
    for assignment in active:
        assignment.is_active = False
        assignment.end_date = now
    db.commit()
    return {"message": f"Cleared {count} room assignments", "count": count}


@router.get("/dorm/occupancy")
async def get_dorm_occupancy(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get occupancy status for all dorms"""
    result = {}
    for dorm_name, dorm_info in DORM_CONFIG.items():
        assignments = db.query(RoomAssignment).filter(
            RoomAssignment.dorm == dorm_name,
            RoomAssignment.is_active == True
        ).count()
        result[dorm_name] = {
            "capacity": dorm_info.capacity,
            "occupied": assignments,
            "available": dorm_info.capacity - assignments,
            "occupancy_rate": round((assignments / dorm_info.capacity) * 100, 2)
        }
    
    return result


@router.get("/dorm/{dorm}/occupancy")
async def get_dorm_occupancy_detail(dorm: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get detailed occupancy for a specific dorm"""
    if dorm not in [d.value for d in DormName]:
        raise HTTPException(status_code=400, detail="Invalid dorm")
    
    dorm_info = DORM_CONFIG[DormName(dorm)]
    rooms_per_pod = dorm_info.rooms_per_pod
    
    result = {}
    for pod in dorm_info.pods:
        occupied_rooms = []
        for room in range(1, rooms_per_pod + 1):
            assignment = db.query(RoomAssignment).filter(
                RoomAssignment.dorm == dorm,
                RoomAssignment.pod == pod,
                RoomAssignment.room_number == room,
                RoomAssignment.is_active == True
            ).first()
            
            if assignment:
                occupied_rooms.append({
                    "room": room,
                    "youth_id": assignment.youth_id,
                    "assignment_date": assignment.assignment_date.isoformat() if assignment.assignment_date else None
                })
        
        result[f"Pod {pod}"] = {
            "total_rooms": rooms_per_pod,
            "occupied": len(occupied_rooms),
            "available": rooms_per_pod - len(occupied_rooms),
            "occupancy_rate": round((len(occupied_rooms) / rooms_per_pod) * 100, 2),
            "occupied_rooms": occupied_rooms
        }
    
    return result


@router.get("/export/pdf")
async def export_dorm_assignments_pdf(db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Export all dorm assignments as a PDF with 10x3 grid per pod"""
    try:
        pdf_bytes = generate_dorm_assignments_pdf(db)
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"dorm_assignments_{timestamp}.pdf"
        
        # Create BytesIO object from bytes
        pdf_io = BytesIO(pdf_bytes)
        
        # Return as streaming response
        return StreamingResponse(
            iter([pdf_io.getvalue()]),
            media_type='application/pdf',
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    except Exception as e:
        logger.exception("PDF Export Error")
        raise HTTPException(status_code=500, detail="Error generating PDF")

