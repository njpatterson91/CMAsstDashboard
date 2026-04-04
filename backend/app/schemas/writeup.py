"""
Writeup-related schemas
"""
from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime
from typing import Optional, TYPE_CHECKING

from app.models.enums import WriteupStatus

if TYPE_CHECKING:
    from app.schemas.staff import StaffResponse


# ============== OFFENSE CATEGORY SCHEMAS ==============
class OffenseCategoryBase(BaseModel):
    category_name: str = Field(..., max_length=200)
    category_type: str = Field(..., max_length=50)  # "Minor Offense", "Major Offense", "Major Offense SIR"
    points: int
    description: Optional[str] = Field(None, max_length=1000)
    order: int = 0
    is_active: bool = True


class OffenseCategoryCreate(OffenseCategoryBase):
    pass


class OffenseCategoryUpdate(BaseModel):
    category_name: Optional[str] = Field(None, max_length=200)
    points: Optional[int] = None
    description: Optional[str] = Field(None, max_length=1000)
    order: Optional[int] = None
    is_active: Optional[bool] = None


class OffenseCategoryResponse(OffenseCategoryBase):
    id: int
    date_created: datetime
    date_modified: datetime
    
    model_config = ConfigDict(from_attributes=True)


# ============== RESIDENT RESPONSE SCHEMAS ==============
class ResidentResponseBase(BaseModel):
    response_type: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=1000)


class ResidentResponseCreate(ResidentResponseBase):
    pass


class ResidentResponseResponse(ResidentResponseBase):
    id: int
    
    model_config = ConfigDict(from_attributes=True)


# ============== DISCIPLINARY BOARD OUTCOME SCHEMAS ==============
class DisciplinaryBoardOutcomeBase(BaseModel):
    outcome_type: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=1000)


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
    incident_time: Optional[str] = Field(None, max_length=20)
    incident_location: Optional[str] = Field(None, max_length=200)
    incident_description: Optional[str] = Field(None, max_length=5000)
    youth_statement: Optional[str] = Field(None, max_length=5000)
    issuing_staff_id: Optional[int] = None
    issuing_staff_name: Optional[str] = Field(None, max_length=200)


class WriteupCreate(WriteupBase):
    pass


class WriteupUpdate(BaseModel):
    youth_id: Optional[int] = None
    offense_category_id: Optional[int] = None
    incident_date: Optional[datetime] = None
    incident_time: Optional[str] = Field(None, max_length=20)
    incident_location: Optional[str] = Field(None, max_length=200)
    incident_description: Optional[str] = Field(None, max_length=5000)
    youth_statement: Optional[str] = Field(None, max_length=5000)
    issuing_staff_id: Optional[int] = None
    issuing_staff_name: Optional[str] = Field(None, max_length=200)
    resident_response_id: Optional[int] = None
    staff_notes: Optional[str] = Field(None, max_length=5000)
    board_hearing_conducted: Optional[bool] = None
    board_hearing_date: Optional[datetime] = None
    board_notes: Optional[str] = Field(None, max_length=5000)
    board_outcome_id: Optional[int] = None
    status: Optional[WriteupStatus] = None


class MatchCompletedPDFRequest(BaseModel):
    """Request schema for matching completed PDF to writeup"""
    temp_filename: str = Field(..., max_length=500)
    board_outcome_id: Optional[int] = None
    board_notes: Optional[str] = Field(None, max_length=5000)
    status: Optional[str] = Field(None, description="Writeup status to set: Draft, Submitted, Pending_Board_Review, Closed")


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


# ============== CASE MANAGER REPORT SCHEMAS ==============
class WriteupReportItem(BaseModel):
    """Simplified writeup for the case manager report"""
    id: int
    incident_date: datetime
    incident_time: Optional[str] = None
    incident_location: Optional[str] = None
    incident_description: Optional[str] = None
    offense_category_name: Optional[str] = None
    category_type: Optional[str] = None
    status: str
    issuing_staff_name: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)


class YouthReportItem(BaseModel):
    """Youth with their writeups for the report"""
    id: int
    first_name: str
    last_name: str
    writeups: list[WriteupReportItem] = []
    
    model_config = ConfigDict(from_attributes=True)


class CaseManagerReportItem(BaseModel):
    """Case manager with their youth and writeups"""
    id: Optional[int] = None
    first_name: Optional[str] = "Unassigned"
    last_name: Optional[str] = ""
    position: Optional[str] = None
    youth: list[YouthReportItem] = []
    
    model_config = ConfigDict(from_attributes=True)


class CaseManagerWriteupsReport(BaseModel):
    """Complete report of writeups grouped by case manager"""
    start_date: datetime
    end_date: datetime
    case_managers: list[CaseManagerReportItem] = []
    total_writeups: int = 0
    
    model_config = ConfigDict(from_attributes=True)
