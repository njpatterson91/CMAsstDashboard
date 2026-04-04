"""
Approved Visitor Service – approve / reject workflow
"""
from sqlalchemy.orm import Session
from datetime import datetime, timezone

from app.models import ApprovedVisitor, ApprovedVisitorStatus
from app.schemas import ApprovedVisitorCreate, ApprovedVisitorUpdate
from app.services.base import CRUDBase


class ApprovedVisitorService(CRUDBase[ApprovedVisitor, ApprovedVisitorCreate, ApprovedVisitorUpdate]):
    model = ApprovedVisitor

    @classmethod
    def approve(cls, db: Session, visitor_id: int, approved_by_id: int) -> ApprovedVisitor:
        visitor = cls.get_or_404(db, visitor_id, label="Visitor")
        visitor.status = ApprovedVisitorStatus.APPROVED
        visitor.approval_date = datetime.now(timezone.utc)
        visitor.approved_by_id = approved_by_id
        visitor.is_active = True
        db.commit()
        db.refresh(visitor)
        return visitor

    @classmethod
    def reject(cls, db: Session, visitor_id: int, rejected_by_id: int) -> ApprovedVisitor:
        visitor = cls.get_or_404(db, visitor_id, label="Visitor")
        visitor.status = ApprovedVisitorStatus.REJECTED
        visitor.approval_date = datetime.now(timezone.utc)
        visitor.approved_by_id = rejected_by_id
        visitor.is_active = False
        db.commit()
        db.refresh(visitor)
        return visitor
