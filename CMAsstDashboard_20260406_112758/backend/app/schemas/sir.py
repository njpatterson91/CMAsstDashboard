"""
SIR (Serious Incident Report) schemas
"""
from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime
from typing import Optional

from app.models.enums import SIRStatus


class SIRBase(BaseModel):
    youth_id: int
    offense_category_id: int
    title: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = Field(None, max_length=5000)
    status: Optional[SIRStatus] = SIRStatus.OPEN


class SIRCreate(SIRBase):
    pass


class SIRUpdate(BaseModel):
    offense_category_id: Optional[int] = None
    title: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = Field(None, max_length=5000)
    status: Optional[SIRStatus] = None


class SIRResponse(SIRBase):
    id: int
    offense_category_name: Optional[str] = None
    date_created: datetime
    date_modified: datetime
    
    model_config = ConfigDict(from_attributes=True)
