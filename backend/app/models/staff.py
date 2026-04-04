"""
Staff-related models: Staff, Contractor, JSW
"""
from sqlalchemy import Column, Integer, String, DateTime, func
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base
from app.models.mixins import SoftDeleteMixin


class Staff(SoftDeleteMixin, Base):
    __tablename__ = "staff"
    
    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    position = Column(String, nullable=False)  # Case Manager, Therapist, etc.
    phone = Column(Integer, nullable=True)  # 4-digit extension
    email = Column(String, nullable=True)
    date_created = Column(DateTime, default=func.now())
    date_modified = Column(DateTime, default=func.now(), onupdate=func.now())
    
    # Relationships
    youth_as_case_manager = relationship("Youth", foreign_keys="Youth.case_manager_id", back_populates="case_manager")
    youth_as_therapist = relationship("Youth", foreign_keys="Youth.therapist_id", back_populates="therapist")


class Contractor(SoftDeleteMixin, Base):
    __tablename__ = "contractors"
    
    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    company = Column(String, nullable=True)
    position = Column(String, nullable=True)  # Counselor, Instructor, Service Provider, etc.
    phone = Column(String, nullable=True)
    email = Column(String, nullable=True)
    date_created = Column(DateTime, default=func.now())
    date_modified = Column(DateTime, default=func.now(), onupdate=func.now())


class JSW(SoftDeleteMixin, Base):
    __tablename__ = "jsw"
    
    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    date_created = Column(DateTime, default=func.now())
    date_modified = Column(DateTime, default=func.now(), onupdate=func.now())
    
    # Relationships
    youth = relationship("Youth", back_populates="jsw")
