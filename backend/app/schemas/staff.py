"""
Staff-related schemas: Staff, Contractor, JSW
"""
from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional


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
    phone: Optional[int] = None
    email: Optional[str] = None


class StaffResponse(StaffBase):
    id: int
    date_created: datetime
    date_modified: datetime
    
    model_config = ConfigDict(from_attributes=True)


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
    
    model_config = ConfigDict(from_attributes=True)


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
    
    model_config = ConfigDict(from_attributes=True)
