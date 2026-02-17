"""
SIR (Serious Incident Report) schemas
"""
from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional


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
    
    model_config = ConfigDict(from_attributes=True)
