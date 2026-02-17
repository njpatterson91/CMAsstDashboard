"""
Room Assignment schemas
"""
from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional


class RoomAssignmentBase(BaseModel):
    youth_id: int
    dorm: str
    pod: int
    room_number: int


class RoomAssignmentCreate(RoomAssignmentBase):
    pass


class RoomAssignmentUpdate(BaseModel):
    dorm: Optional[str] = None
    pod: Optional[int] = None
    room_number: Optional[int] = None


class RoomAssignmentResponse(RoomAssignmentBase):
    id: int
    assignment_date: datetime
    date_created: datetime
    date_modified: datetime
    
    model_config = ConfigDict(from_attributes=True)
