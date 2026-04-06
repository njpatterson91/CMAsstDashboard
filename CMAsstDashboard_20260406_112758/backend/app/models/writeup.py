"""
Writeup-related models: OffenseCategory, ResidentResponse, DisciplinaryBoardOutcome, Writeup
"""
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum, Text, Boolean, func
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base
from app.models.mixins import SoftDeleteMixin
from app.models.enums import OffenseCategoryType, ResidentResponseType, DisciplinaryBoardOutcomeType


class OffenseCategory(Base):
    __tablename__ = "offense_categories"
    
    id = Column(Integer, primary_key=True, index=True)
    category_name = Column(String, nullable=False, unique=True)
    category_type = Column(Enum(OffenseCategoryType), nullable=False, index=True)
    points = Column(Integer, nullable=False)  # 25 for minor, 100 for major
    description = Column(Text, nullable=True)
    order = Column(Integer, nullable=False)  # For ordering in UI
    is_active = Column(Boolean, default=True)
    date_created = Column(DateTime, default=func.now())
    date_modified = Column(DateTime, default=func.now(), onupdate=func.now())
    
    # Relationships
    writeups = relationship("Writeup", back_populates="offense_category")
    sirs = relationship("SIR", back_populates="offense_category")


class ResidentResponse(Base):
    __tablename__ = "resident_responses"
    
    id = Column(Integer, primary_key=True, index=True)
    response_type = Column(Enum(ResidentResponseType), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    date_created = Column(DateTime, default=func.now())
    
    # Relationships
    writeups = relationship("Writeup", back_populates="resident_response")


class DisciplinaryBoardOutcome(Base):
    __tablename__ = "disciplinary_board_outcomes"
    
    id = Column(Integer, primary_key=True, index=True)
    outcome_type = Column(Enum(DisciplinaryBoardOutcomeType), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    date_created = Column(DateTime, default=func.now())
    
    # Relationships
    writeups = relationship("Writeup", back_populates="board_outcome")


class Writeup(SoftDeleteMixin, Base):
    __tablename__ = "writeups"
    
    id = Column(Integer, primary_key=True, index=True)
    youth_id = Column(Integer, ForeignKey("youth.id", ondelete="CASCADE"), nullable=True, index=True)
    issuing_staff_id = Column(Integer, ForeignKey("staff.id", ondelete="SET NULL"), nullable=True, index=True)
    offense_category_id = Column(Integer, ForeignKey("offense_categories.id", ondelete="RESTRICT"), nullable=True, index=True)
    resident_response_id = Column(Integer, ForeignKey("resident_responses.id", ondelete="SET NULL"), nullable=True)
    board_outcome_id = Column(Integer, ForeignKey("disciplinary_board_outcomes.id", ondelete="SET NULL"), nullable=True)
    
    # Writeup Details
    incident_date = Column(DateTime, nullable=False, index=True)
    incident_time = Column(String, nullable=True)  # HH:MM format
    incident_location = Column(String, nullable=True)
    incident_description = Column(Text, nullable=True)
    
    # Youth Response
    youth_statement = Column(Text, nullable=True)
    
    # Staff Documentation
    issuing_staff_name = Column(String, nullable=True)  # Denormalized for convenience
    staff_notes = Column(Text, nullable=True)
    
    # Disciplinary Board
    board_hearing_conducted = Column(Boolean, default=False)
    board_hearing_date = Column(DateTime, nullable=True)
    board_notes = Column(Text, nullable=True)
    
    # Status Tracking
    status = Column(String, default="Draft", index=True)  # Draft, Submitted, Pending_Board_Review, Closed
    pdf_filename = Column(String, nullable=True)
    
    date_created = Column(DateTime, default=func.now())
    date_modified = Column(DateTime, default=func.now(), onupdate=func.now())
    
    # Relationships
    youth = relationship("Youth", back_populates="writeups")
    offense_category = relationship("OffenseCategory", back_populates="writeups")
    issuing_staff = relationship("Staff", foreign_keys=[issuing_staff_id])
    resident_response = relationship("ResidentResponse", back_populates="writeups")
    board_outcome = relationship("DisciplinaryBoardOutcome", back_populates="writeups")
