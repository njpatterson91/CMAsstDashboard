from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


# ============== AUTH SCHEMAS ==============
class UserLogin(BaseModel):
    email: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    email: Optional[str] = None


# ============== STAFF SCHEMAS ==============
class StaffBase(BaseModel):
    first_name: str
    last_name: str
    position: str
    phone: Optional[int] = None  # 4-digit extension
    email: Optional[str] = None


class StaffCreate(StaffBase):
    pass


class StaffUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    position: Optional[str] = None
    phone: Optional[int] = None  # 4-digit extension
    email: Optional[str] = None


class StaffResponse(StaffBase):
    id: int
    date_created: datetime
    date_modified: datetime
    
    class Config:
        from_attributes = True


# ============== CONTRACTOR SCHEMAS ==============
class ContractorBase(BaseModel):
    first_name: str
    last_name: str
    company: Optional[str] = None
    position: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None


class ContractorCreate(ContractorBase):
    pass


class ContractorUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    company: Optional[str] = None
    position: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None


class ContractorResponse(ContractorBase):
    id: int
    date_created: datetime
    date_modified: datetime
    
    class Config:
        from_attributes = True


# ============== JSW SCHEMAS ==============
class JSWBase(BaseModel):
    first_name: str
    last_name: str
    phone: Optional[str] = None


class JSWCreate(JSWBase):
    pass


class JSWUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None


class JSWResponse(JSWBase):
    id: int
    date_created: datetime
    date_modified: datetime
    
    class Config:
        from_attributes = True


# ============== YOUTH SCHEMAS ==============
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
    
    class Config:
        from_attributes = True


class YouthDetail(YouthResponse):
    jsw: Optional[JSWResponse] = None
    case_manager: Optional[StaffResponse] = None
    therapist: Optional[StaffResponse] = None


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
    
    class Config:
        from_attributes = True


# ============== RESIDENT RESPONSE SCHEMAS ==============
class ResidentResponseBase(BaseModel):
    response_type: str  # "Accepts Responsibility", "Pleads Not Guilty", "Refused to Sign"
    description: Optional[str] = None


class ResidentResponseCreate(ResidentResponseBase):
    pass


class ResidentResponseResponse(ResidentResponseBase):
    id: int
    
    class Config:
        from_attributes = True


# ============== DISCIPLINARY BOARD OUTCOME SCHEMAS ==============
class DisciplinaryBoardOutcomeBase(BaseModel):
    outcome_type: str  # "Upheld", "Dropped", "Reduced"
    description: Optional[str] = None


class DisciplinaryBoardOutcomeCreate(DisciplinaryBoardOutcomeBase):
    pass


class DisciplinaryBoardOutcomeResponse(DisciplinaryBoardOutcomeBase):
    id: int
    
    class Config:
        from_attributes = True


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
    
    class Config:
        from_attributes = True


class WriteupDetail(WriteupResponse):
    offense_category: Optional[OffenseCategoryResponse] = None
    issuing_staff: Optional[StaffResponse] = None
    resident_response: Optional[ResidentResponseResponse] = None
    board_outcome: Optional[DisciplinaryBoardOutcomeResponse] = None
    
    class Config:
        from_attributes = True


# ============== APPROVED VISITOR SCHEMAS ==============
class ApprovedVisitorBase(BaseModel):
    youth_id: int
    first_name: str
    last_name: str
    relation_to_youth: str
    phone: Optional[str] = None
    notes: Optional[str] = None
    is_active: Optional[bool] = True


class ApprovedVisitorCreate(ApprovedVisitorBase):
    pass


class ApprovedVisitorUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    relation_to_youth: Optional[str] = None
    phone: Optional[str] = None
    notes: Optional[str] = None
    is_active: Optional[bool] = None


class ApprovedVisitorResponse(ApprovedVisitorBase):
    id: int
    date_created: datetime
    date_modified: datetime
    
    class Config:
        from_attributes = True


# ============== VISITATION SCHEMAS ==============
class VisitationBase(BaseModel):
    youth_id: int
    approved_visitor_id: Optional[int] = None
    visitor_name: Optional[str] = None  # Legacy field
    visit_date: datetime
    duration_minutes: Optional[int] = None
    notes: Optional[str] = None


class VisitationCreate(VisitationBase):
    pass


class VisitationUpdate(BaseModel):
    approved_visitor_id: Optional[int] = None
    visitor_name: Optional[str] = None
    visit_date: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    notes: Optional[str] = None


class VisitationResponse(VisitationBase):
    id: int
    date_created: datetime
    date_modified: datetime
    
    class Config:
        from_attributes = True


# ============== ROOM ASSIGNMENT SCHEMAS ==============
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
    
    class Config:
        from_attributes = True


# ============== SIR SCHEMAS ==============
class SIRBase(BaseModel):
    youth_id: int
    title: str
    description: Optional[str] = None
    severity: Optional[str] = None
    status: Optional[str] = "Open"


class SIRCreate(SIRBase):
    pass


class SIRUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    severity: Optional[str] = None
    status: Optional[str] = None


class SIRResponse(SIRBase):
    id: int
    date_created: datetime
    date_modified: datetime
    
    class Config:
        from_attributes = True
