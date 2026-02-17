"""
Youth model
"""
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base


class Youth(Base):
    __tablename__ = "youth"
    
    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    date_of_birth = Column(DateTime, nullable=True)
    date_of_arrival = Column(DateTime, nullable=True)
    jsw_id = Column(Integer, ForeignKey("jsw.id", ondelete="SET NULL"), nullable=True)
    case_manager_id = Column(Integer, ForeignKey("staff.id", ondelete="SET NULL"), nullable=True)
    therapist_id = Column(Integer, ForeignKey("staff.id", ondelete="SET NULL"), nullable=True)
    security_level = Column(String, nullable=True)  # Hardware Secure, Staff Secure
    photo_path = Column(String, nullable=True)
    date_created = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    jsw = relationship("JSW", back_populates="youth")
    case_manager = relationship("Staff", foreign_keys=[case_manager_id], back_populates="youth_as_case_manager")
    therapist = relationship("Staff", foreign_keys=[therapist_id], back_populates="youth_as_therapist")
    writeups = relationship("Writeup", back_populates="youth", cascade="all, delete-orphan")
    visitations = relationship("Visitation", back_populates="youth", cascade="all, delete-orphan")
    approved_visitors = relationship("ApprovedVisitor", back_populates="youth", cascade="all, delete-orphan")
    room_assignments = relationship("RoomAssignment", back_populates="youth", cascade="all, delete-orphan")
    sirs = relationship("SIR", back_populates="youth", cascade="all, delete-orphan")
