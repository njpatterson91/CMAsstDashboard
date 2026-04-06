"""
SIR (Serious Incident Report) model
"""
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base
from app.models.mixins import SoftDeleteMixin


class SIR(SoftDeleteMixin, Base):
    __tablename__ = "sirs"
    
    id = Column(Integer, primary_key=True, index=True)
    youth_id = Column(Integer, ForeignKey("youth.id", ondelete="CASCADE"), nullable=False, index=True)
    offense_category_id = Column(Integer, ForeignKey("offense_categories.id", ondelete="RESTRICT"), nullable=False, index=True)
    title = Column(String, nullable=True)
    description = Column(String, nullable=True)
    status = Column(String, default="Open", index=True)  # Open, In Progress, Closed
    date_created = Column(DateTime, default=func.now())
    date_modified = Column(DateTime, default=func.now(), onupdate=func.now())
    
    # Relationships
    youth = relationship("Youth", back_populates="sirs")
    offense_category = relationship("OffenseCategory", back_populates="sirs")
