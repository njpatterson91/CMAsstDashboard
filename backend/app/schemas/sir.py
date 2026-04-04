"""
SIR (Serious Incident Report) schemas
"""
from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime
from typing import Optional

from app.models.enums import SIRStatus, SIRSeverity


class SIRBase(BaseModel):
    youth_id: int
    title: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=5000)
    severity: Optional[SIRSeverity] = None
    status: Optional[SIRStatus] = SIRStatus.OPEN


class SIRCreate(SIRBase):
    pass


class SIRUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = Field(None, max_length=5000)
    severity: Optional[SIRSeverity] = None
    status: Optional[SIRStatus] = None


class SIRResponse(SIRBase):
    id: int
    date_created: datetime
    date_modified: datetime
    
    model_config = ConfigDict(from_attributes=True)
