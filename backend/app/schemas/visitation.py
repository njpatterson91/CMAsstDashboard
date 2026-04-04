"""
Visitation-related schemas
"""
from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime
from typing import Optional

from app.models.enums import ApprovedVisitorStatus


# ============== APPROVED VISITOR SCHEMAS ==============
class ApprovedVisitorBase(BaseModel):
    youth_id: int
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    relation_to_youth: str = Field(..., max_length=100)
    phone: Optional[str] = Field(None, max_length=30)
    notes: Optional[str] = Field(None, max_length=2000)
    is_active: Optional[bool] = True
    status: Optional[ApprovedVisitorStatus] = ApprovedVisitorStatus.PENDING


class ApprovedVisitorCreate(ApprovedVisitorBase):
    pass


class ApprovedVisitorUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    relation_to_youth: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=30)
    notes: Optional[str] = Field(None, max_length=2000)
    is_active: Optional[bool] = None
    status: Optional[ApprovedVisitorStatus] = None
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
    visitor_name: Optional[str] = Field(None, max_length=200)
    visit_date: datetime
    duration_minutes: Optional[int] = None
    notes: Optional[str] = Field(None, max_length=2000)


class VisitationCreate(VisitationBase):
    pass


class VisitationUpdate(BaseModel):
    approved_visitor_id: Optional[int] = None
    visitor_name: Optional[str] = Field(None, max_length=200)
    visit_date: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    notes: Optional[str] = Field(None, max_length=2000)


class VisitationResponse(VisitationBase):
    id: int
    date_created: datetime
    date_modified: datetime
    
    model_config = ConfigDict(from_attributes=True)
