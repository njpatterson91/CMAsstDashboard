"""
Youth schemas
"""
from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime, date
from typing import Optional, TYPE_CHECKING

if TYPE_CHECKING:
    from app.schemas.staff import StaffResponse, JSWResponse


class YouthBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: Optional[datetime] = None
    date_of_arrival: Optional[datetime] = None
    jsw_id: Optional[int] = None
    case_manager_id: Optional[int] = None
    therapist_id: Optional[int] = None
    security_level: Optional[str] = Field(None, max_length=50)
    status: Optional[int] = 0  # 0 = active, 1 = dismissed
    phase: Optional[str] = Field(None, max_length=50)
    date_off_red: Optional[date] = None
    phase_freeze: Optional[bool] = False
    phase_freeze_date: Optional[date] = None


class YouthCreate(YouthBase):
    pass


class YouthUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[datetime] = None
    date_of_arrival: Optional[datetime] = None
    jsw_id: Optional[int] = None
    case_manager_id: Optional[int] = None
    therapist_id: Optional[int] = None
    security_level: Optional[str] = Field(None, max_length=50)
    status: Optional[int] = None  # 0 = active, 1 = dismissed
    phase: Optional[str] = Field(None, max_length=50)
    date_off_red: Optional[date] = None
    phase_freeze: Optional[bool] = None
    phase_freeze_date: Optional[date] = None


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
