"""
Writeup-related schemas
"""
from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional, TYPE_CHECKING

if TYPE_CHECKING:
    from app.schemas.staff import StaffResponse


# ============== OFFENSE CATEGORY SCHEMAS ==============
class OffenseCategoryBase(BaseModel):
    category_name: str
    category_type: str  # "Minor Offense", "Major Offense", "Major Offense SIR"
    points: int
    description: Optional[str] = None
    order: int = 0
    is_active: bool = True


class OffenseCategoryCreate(OffenseCategoryBase):
    pass


class OffenseCategoryUpdate(BaseModel):
    category_name: Optional[str] = None
    points: Optional[int] = None
    description: Optional[str] = None
    order: Optional[int] = None
    is_active: Optional[bool] = None


class OffenseCategoryResponse(OffenseCategoryBase):
    id: int
    date_created: datetime
    date_modified: datetime
    
    model_config = ConfigDict(from_attributes=True)


# ============== RESIDENT RESPONSE SCHEMAS ==============
class ResidentResponseBase(BaseModel):
    response_type: str
    description: Optional[str] = None


class ResidentResponseCreate(ResidentResponseBase):
    pass


class ResidentResponseResponse(ResidentResponseBase):
    id: int
    
    model_config = ConfigDict(from_attributes=True)


# ============== DISCIPLINARY BOARD OUTCOME SCHEMAS ==============
class DisciplinaryBoardOutcomeBase(BaseModel):
    outcome_type: str
    description: Optional[str] = None


class DisciplinaryBoardOutcomeCreate(DisciplinaryBoardOutcomeBase):
    pass


class DisciplinaryBoardOutcomeResponse(DisciplinaryBoardOutcomeBase):
    id: int
    
    model_config = ConfigDict(from_attributes=True)


# ============== WRITEUP SCHEMAS ==============
class WriteupBase(BaseModel):
    youth_id: Optional[int] = None
    offense_category_id: Optional[int] = None
    incident_date: datetime
    incident_time: Optional[str] = None
    incident_location: Optional[str] = None
    incident_description: Optional[str] = None
    youth_statement: Optional[str] = None
    issuing_staff_id: Optional[int] = None
    issuing_staff_name: Optional[str] = None


class WriteupCreate(WriteupBase):
    pass


class WriteupUpdate(BaseModel):
    youth_id: Optional[int] = None
    offense_category_id: Optional[int] = None
    incident_date: Optional[datetime] = None
    incident_time: Optional[str] = None
    incident_location: Optional[str] = None
    incident_description: Optional[str] = None
    youth_statement: Optional[str] = None
    issuing_staff_id: Optional[int] = None
    issuing_staff_name: Optional[str] = None
    resident_response_id: Optional[int] = None
    staff_notes: Optional[str] = None
    board_hearing_conducted: Optional[bool] = None
    board_hearing_date: Optional[datetime] = None
    board_notes: Optional[str] = None
    board_outcome_id: Optional[int] = None
    status: Optional[str] = None


class WriteupResponse(WriteupBase):
    id: int
    resident_response_id: Optional[int] = None
    board_outcome_id: Optional[int] = None
    board_hearing_conducted: bool
    board_hearing_date: Optional[datetime] = None
    status: str
    pdf_filename: Optional[str] = None
    date_created: datetime
    date_modified: datetime
    
    model_config = ConfigDict(from_attributes=True)


class WriteupDetail(WriteupResponse):
    offense_category: Optional[OffenseCategoryResponse] = None
    issuing_staff: Optional["StaffResponse"] = None
    resident_response: Optional[ResidentResponseResponse] = None
    board_outcome: Optional[DisciplinaryBoardOutcomeResponse] = None
    
    model_config = ConfigDict(from_attributes=True)
