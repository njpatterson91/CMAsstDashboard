"""
Youth schemas
"""
from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional, TYPE_CHECKING

if TYPE_CHECKING:
    from app.schemas.staff import StaffResponse, JSWResponse


class YouthBase(BaseModel):
    first_name: str
    last_name: str
    date_of_birth: Optional[datetime] = None
    date_of_arrival: Optional[datetime] = None
    jsw_id: Optional[int] = None
    case_manager_id: Optional[int] = None
    therapist_id: Optional[int] = None
    security_level: Optional[str] = None


class YouthCreate(YouthBase):
    pass


class YouthUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    date_of_birth: Optional[datetime] = None
    date_of_arrival: Optional[datetime] = None
    jsw_id: Optional[int] = None
    case_manager_id: Optional[int] = None
    therapist_id: Optional[int] = None
    security_level: Optional[str] = None


class YouthResponse(YouthBase):
    id: int
    photo_path: Optional[str] = None
    date_created: datetime
    date_modified: datetime
    
    model_config = ConfigDict(from_attributes=True)


class YouthDetail(YouthResponse):
    jsw: Optional["JSWResponse"] = None
    case_manager: Optional["StaffResponse"] = None
    therapist: Optional["StaffResponse"] = None
    
    model_config = ConfigDict(from_attributes=True)
