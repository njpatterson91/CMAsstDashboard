"""
Room Assignment Service – occupancy calculations, soft-delete workflow
"""
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from typing import Dict, Any

from app.models import RoomAssignment, DORM_CONFIG, DormName
from app.schemas import RoomAssignmentCreate, RoomAssignmentUpdate
from app.services.base import CRUDBase


class RoomAssignmentService(CRUDBase[RoomAssignment, RoomAssignmentCreate, RoomAssignmentUpdate]):
    model = RoomAssignment

    @classmethod
    def deactivate(cls, db: Session, assignment_id: int) -> RoomAssignment:
        """Soft-delete: mark assignment inactive and set end_date."""
        assignment = cls.get_or_404(db, assignment_id, label="Room assignment")
        assignment.is_active = False
        assignment.end_date = datetime.now(timezone.utc)
        db.commit()
        db.refresh(assignment)
        return assignment

    @classmethod
    def get_all_occupancy(cls, db: Session) -> Dict[str, Any]:
        """Return occupancy summary for every dorm."""
        result = {}
        for dorm_name, dorm_info in DORM_CONFIG.items():
            count = db.query(RoomAssignment).filter(
                RoomAssignment.dorm == dorm_name,
                RoomAssignment.is_active == True,
            ).count()
            result[dorm_name] = {
                "capacity": dorm_info.capacity,
                "occupied": count,
                "available": dorm_info.capacity - count,
                "occupancy_rate": round((count / dorm_info.capacity) * 100, 2),
            }
        return result
