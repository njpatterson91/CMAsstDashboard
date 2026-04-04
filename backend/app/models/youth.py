"""
Youth model
"""
from sqlalchemy import Column, Integer, String, DateTime, Date, ForeignKey, Boolean, func
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base
from app.models.mixins import SoftDeleteMixin


class Youth(SoftDeleteMixin, Base):
    __tablename__ = "youth"
    
    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    date_of_birth = Column(DateTime, nullable=True)
    date_of_arrival = Column(DateTime, nullable=True)
    jsw_id = Column(Integer, ForeignKey("jsw.id", ondelete="SET NULL"), nullable=True, index=True)
    case_manager_id = Column(Integer, ForeignKey("staff.id", ondelete="SET NULL"), nullable=True, index=True)
    therapist_id = Column(Integer, ForeignKey("staff.id", ondelete="SET NULL"), nullable=True, index=True)
    security_level = Column(String, nullable=True)  # Hardware Secure, Staff Secure
    photo_path = Column(String, nullable=True)
    status = Column(Integer, nullable=False, default=0, server_default='0', index=True)  # 0 = active, 1 = dismissed
    
    # Phase tracking fields
    phase = Column(String(50), nullable=True)  # e.g. "2(1)", "RED LEVEL", "4(6)"
    date_off_red = Column(Date, nullable=True)  # Date youth comes off red level
    phase_freeze = Column(Boolean, nullable=True, default=False)  # Phase Freeze (PF) status
    phase_freeze_date = Column(Date, nullable=True)  # Date associated with Phase Freeze
    
    date_created = Column(DateTime, default=func.now())
    date_modified = Column(DateTime, default=func.now(), onupdate=func.now())
    
    # Relationships
    jsw = relationship("JSW", back_populates="youth")
    case_manager = relationship("Staff", foreign_keys=[case_manager_id], back_populates="youth_as_case_manager")
    therapist = relationship("Staff", foreign_keys=[therapist_id], back_populates="youth_as_therapist")
    writeups = relationship("Writeup", back_populates="youth", cascade="all, delete-orphan")
    visitations = relationship("Visitation", back_populates="youth", cascade="all, delete-orphan")
    approved_visitors = relationship("ApprovedVisitor", back_populates="youth", cascade="all, delete-orphan")
    room_assignments = relationship("RoomAssignment", back_populates="youth", cascade="all, delete-orphan")
    sirs = relationship("SIR", back_populates="youth", cascade="all, delete-orphan")
    phase_records = relationship("PhaseRecord", back_populates="youth", cascade="all, delete-orphan")
    folder_snapshots = relationship("FolderSnapshot", back_populates="youth", cascade="all, delete-orphan")
