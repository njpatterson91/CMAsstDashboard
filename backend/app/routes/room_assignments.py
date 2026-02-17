from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import RoomAssignment, Youth
from app.schemas import RoomAssignmentCreate, RoomAssignmentUpdate, RoomAssignmentResponse
from app.utils.dorm_pdf_generator import generate_dorm_assignments_pdf
from typing import List
from datetime import datetime
from io import BytesIO

router = APIRouter()


@router.get("/", response_model=List[RoomAssignmentResponse])
async def list_room_assignments(dorm: str = None, youth_id: int = None, db: Session = Depends(get_db)):
    """Get all room assignments with optional filtering"""
    query = db.query(RoomAssignment)
    
    if dorm:
        query = query.filter(RoomAssignment.dorm == dorm)
    if youth_id:
        query = query.filter(RoomAssignment.youth_id == youth_id)
    
    return query.all()


@router.get("/{assignment_id}", response_model=RoomAssignmentResponse)
async def get_room_assignment(assignment_id: int, db: Session = Depends(get_db)):
    """Get a specific room assignment"""
    assignment = db.query(RoomAssignment).filter(RoomAssignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Room assignment not found")
    return assignment


@router.post("/", response_model=RoomAssignmentResponse)
async def create_room_assignment(assignment: RoomAssignmentCreate, db: Session = Depends(get_db)):
    """Create a new room assignment"""
    # Validate youth exists
    if not db.query(Youth).filter(Youth.id == assignment.youth_id).first():
        raise HTTPException(status_code=400, detail="Youth not found")
    
    # Check if youth is already assigned to a room
    existing = db.query(RoomAssignment).filter(RoomAssignment.youth_id == assignment.youth_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Youth is already assigned to a room")
    
    db_assignment = RoomAssignment(**assignment.model_dump())
    db.add(db_assignment)
    db.commit()
    db.refresh(db_assignment)
    return db_assignment


@router.put("/{assignment_id}", response_model=RoomAssignmentResponse)
async def update_room_assignment(assignment_id: int, assignment: RoomAssignmentUpdate, db: Session = Depends(get_db)):
    """Update a room assignment (move a youth to different room)"""
    db_assignment = db.query(RoomAssignment).filter(RoomAssignment.id == assignment_id).first()
    if not db_assignment:
        raise HTTPException(status_code=404, detail="Room assignment not found")
    
    update_data = assignment.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_assignment, field, value)
    
    db.commit()
    db.refresh(db_assignment)
    return db_assignment


@router.delete("/{assignment_id}")
async def delete_room_assignment(assignment_id: int, db: Session = Depends(get_db)):
    """Delete a room assignment (unassign youth from room)"""
    db_assignment = db.query(RoomAssignment).filter(RoomAssignment.id == assignment_id).first()
    if not db_assignment:
        raise HTTPException(status_code=404, detail="Room assignment not found")
    
    db.delete(db_assignment)
    db.commit()
    return {"message": "Room assignment deleted successfully"}


@router.get("/dorm/occupancy")
async def get_dorm_occupancy(db: Session = Depends(get_db)):
    """Get occupancy status for all dorms"""
    # Define dorm structure
    dorm_structure = {
        "Alpha": {"pods": 4, "rooms_per_pod": 12, "capacity": 48},
        "Bravo": {"pods": 4, "rooms_per_pod": 12, "capacity": 48},
        "Charlie": {"pods": 2, "rooms_per_pod": 12, "capacity": 24},
        "Delta": {"pods": 2, "rooms_per_pod": 12, "capacity": 24},
    }
    
    result = {}
    for dorm_name, dorm_info in dorm_structure.items():
        assignments = db.query(RoomAssignment).filter(RoomAssignment.dorm == dorm_name).count()
        result[dorm_name] = {
            "capacity": dorm_info["capacity"],
            "occupied": assignments,
            "available": dorm_info["capacity"] - assignments,
            "occupancy_rate": round((assignments / dorm_info["capacity"]) * 100, 2)
        }
    
    return result


@router.get("/dorm/{dorm}/occupancy")
async def get_dorm_occupancy_detail(dorm: str, db: Session = Depends(get_db)):
    """Get detailed occupancy for a specific dorm"""
    valid_dorms = ["Alpha", "Bravo", "Charlie", "Delta"]
    if dorm not in valid_dorms:
        raise HTTPException(status_code=400, detail="Invalid dorm")
    
    # Define pods for this dorm
    pods = 4 if dorm in ["Alpha", "Bravo"] else 2
    rooms_per_pod = 12
    
    result = {}
    for pod in range(1, pods + 1):
        occupied_rooms = []
        for room in range(1, rooms_per_pod + 1):
            assignment = db.query(RoomAssignment).filter(
                RoomAssignment.dorm == dorm,
                RoomAssignment.pod == pod,
                RoomAssignment.room_number == room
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
async def export_dorm_assignments_pdf(db: Session = Depends(get_db)):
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
        import traceback
        print(f"PDF Export Error: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error generating PDF: {str(e)}")

