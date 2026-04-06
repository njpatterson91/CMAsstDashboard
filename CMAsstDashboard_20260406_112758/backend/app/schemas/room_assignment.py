"""
Room Assignment schemas
"""
from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime
from typing import Optional


class RoomAssignmentBase(BaseModel):
    youth_id: int
    dorm: str = Field(..., max_length=50)
    pod: int
    room_number: int


class RoomAssignmentCreate(RoomAssignmentBase):
    notes: Optional[str] = Field(None, max_length=1000)


class RoomAssignmentUpdate(BaseModel):
    dorm: Optional[str] = Field(None, max_length=50)
    pod: Optional[int] = None
    room_number: Optional[int] = None
    notes: Optional[str] = Field(None, max_length=1000)


class RoomAssignmentResponse(RoomAssignmentBase):
    id: int
    assignment_date: datetime
    end_date: Optional[datetime] = None
    is_active: bool
    notes: Optional[str] = None
    date_created: datetime
    date_modified: datetime
    
    model_config = ConfigDict(from_attributes=True)


class RoomAssignmentHistoryResponse(BaseModel):
    """Response for youth room assignment history"""
    youth_id: int
    youth_name: str
    current_assignment: Optional[RoomAssignmentResponse] = None
    history: list[RoomAssignmentResponse]
    total_moves: int
    
    model_config = ConfigDict(from_attributes=True)
