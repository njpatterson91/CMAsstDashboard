"""
Visitation Service – Business logic for visitation records
"""
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import Visitation, Youth, ApprovedVisitor
from app.schemas import VisitationCreate, VisitationUpdate
from app.services.base import CRUDBase


class VisitationService(CRUDBase[Visitation, VisitationCreate, VisitationUpdate]):
    model = Visitation

    @classmethod
    def create_visitation(cls, db: Session, data: VisitationCreate) -> Visitation:
        if not db.query(Youth).filter(Youth.id == data.youth_id, Youth.is_deleted == False).first():  # noqa: E712
            raise HTTPException(status_code=400, detail="Youth not found")
        if data.approved_visitor_id:
            visitor = db.query(ApprovedVisitor).filter(ApprovedVisitor.id == data.approved_visitor_id, ApprovedVisitor.is_deleted == False).first()  # noqa: E712
            if not visitor:
                raise HTTPException(status_code=400, detail="Approved visitor not found")
            if visitor.youth_id != data.youth_id:
                raise HTTPException(status_code=400, detail="Visitor is not approved for this youth")
        return cls.create(db, data)
