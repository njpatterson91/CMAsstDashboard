"""
Visitation-related models: ApprovedVisitor, Visitation
"""
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base


class ApprovedVisitor(Base):
    __tablename__ = "approved_visitors"
    
    id = Column(Integer, primary_key=True, index=True)
    youth_id = Column(Integer, ForeignKey("youth.id", ondelete="CASCADE"), nullable=False)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    relation_to_youth = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    status = Column(String, default="approved", nullable=False)  # pending, approved, rejected
    approval_date = Column(DateTime, nullable=True)
    approved_by_id = Column(Integer, ForeignKey("staff.id", ondelete="SET NULL"), nullable=True)
    notes = Column(Text, nullable=True)
    date_created = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    youth = relationship("Youth", back_populates="approved_visitors")
    approved_by = relationship("Staff")
    visitations = relationship("Visitation", back_populates="approved_visitor")


class Visitation(Base):
    __tablename__ = "visitation"
    
    id = Column(Integer, primary_key=True, index=True)
    youth_id = Column(Integer, ForeignKey("youth.id", ondelete="CASCADE"), nullable=False)
    approved_visitor_id = Column(Integer, ForeignKey("approved_visitors.id", ondelete="CASCADE"), nullable=True)
    visitor_name = Column(String, nullable=True)  # Legacy field, kept for backwards compatibility
    visit_date = Column(DateTime, nullable=False)
    duration_minutes = Column(Integer, nullable=True)
    notes = Column(Text, nullable=True)
    date_created = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    youth = relationship("Youth", back_populates="visitations")
    approved_visitor = relationship("ApprovedVisitor", back_populates="visitations")
