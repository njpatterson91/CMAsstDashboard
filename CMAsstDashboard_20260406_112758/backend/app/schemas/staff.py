"""
Staff-related schemas: Staff, Contractor, JSW
"""
from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime
from typing import Optional


# ============== STAFF SCHEMAS ==============
class StaffBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    position: str = Field(..., max_length=100)
    phone: Optional[int] = None  # 4-digit extension
    email: Optional[str] = Field(None, max_length=255)


class StaffCreate(StaffBase):
    pass


class StaffUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    position: Optional[str] = Field(None, max_length=100)
    phone: Optional[int] = None
    email: Optional[str] = Field(None, max_length=255)


class StaffResponse(StaffBase):
    id: int
    date_created: datetime
    date_modified: datetime
    
    model_config = ConfigDict(from_attributes=True)


# ============== CONTRACTOR SCHEMAS ==============
class ContractorBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    company: Optional[str] = Field(None, max_length=200)
    position: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=30)
    email: Optional[str] = Field(None, max_length=255)


class ContractorCreate(ContractorBase):
    pass


class ContractorUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    company: Optional[str] = Field(None, max_length=200)
    position: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=30)
    email: Optional[str] = Field(None, max_length=255)


class ContractorResponse(ContractorBase):
    id: int
    date_created: datetime
    date_modified: datetime
    
    model_config = ConfigDict(from_attributes=True)


# ============== JSW SCHEMAS ==============
class JSWBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    phone: Optional[str] = Field(None, max_length=30)


class JSWCreate(JSWBase):
    pass


class JSWUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=30)


class JSWResponse(JSWBase):
    id: int
    date_created: datetime
    date_modified: datetime
    
    model_config = ConfigDict(from_attributes=True)
