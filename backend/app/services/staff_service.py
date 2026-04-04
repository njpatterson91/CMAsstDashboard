"""
Staff Service – Business logic for Staff, JSW, and Contractor entities
"""
from sqlalchemy.orm import Session
from typing import List

from app.models import Staff, JSW, Contractor
from app.schemas import (
    StaffCreate, StaffUpdate,
    JSWCreate, JSWUpdate,
    ContractorCreate, ContractorUpdate,
)
from app.services.base import CRUDBase


class StaffService(CRUDBase[Staff, StaffCreate, StaffUpdate]):
    model = Staff

    @classmethod
    def get_by_position(cls, db: Session, position: str) -> List[Staff]:
        return db.query(Staff).filter(Staff.position == position, Staff.is_deleted == False).all()  # noqa: E712


class JSWService(CRUDBase[JSW, JSWCreate, JSWUpdate]):
    model = JSW


class ContractorService(CRUDBase[Contractor, ContractorCreate, ContractorUpdate]):
    model = Contractor
