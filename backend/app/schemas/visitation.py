"""
Visitation-related schemas
"""
from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional


# ============== APPROVED VISITOR SCHEMAS ==============
class ApprovedVisitorBase(BaseModel):
    youth_id: int
    first_name: str
    last_name: str
    relation_to_youth: str
    phone: Optional[str] = None
    notes: Optional[str] =None
    is_active: Optional[bool] = True
    status: Optional[str] = "pending"  # pending, approved, rejected


class ApprovedVisitorCreate(ApprovedVisitorBase):
    pass


class ApprovedVisitorUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    relation_to_youth: Optional[str] = None
    phone: Optional[str] = None
    notes: Optional[str] = None
    is_active: Optional[bool] = None
    status: Optional[str] = None  # pending, approved, rejected
    approved_by_id: Optional[int] = None


class ApprovedVisitorResponse(ApprovedVisitorBase):
    id: int
    status: str
    approval_date: Optional[datetime] = None
    approved_by_id: Optional[int] = None
    date_created: datetime
    date_modified: datetime
    
    model_config = ConfigDict(from_attributes=True)


# ============== VISITATION SCHEMAS ==============
class VisitationBase(BaseModel):
    youth_id: int
    approved_visitor_id: Optional[int] = None
    visitor_name: Optional[str] = None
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
    
    model_config = ConfigDict(from_attributes=True)
