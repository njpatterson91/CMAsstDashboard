"""
Room Assignment model
"""
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Boolean, func
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base


class RoomAssignment(Base):
    __tablename__ = "room_assignment"
    
    id = Column(Integer, primary_key=True, index=True)
    youth_id = Column(Integer, ForeignKey("youth.id", ondelete="CASCADE"), nullable=False, index=True)
    dorm = Column(String, nullable=False, index=True)  # Alpha, Bravo, Charlie, Delta
    pod = Column(Integer, nullable=False)
    room_number = Column(Integer, nullable=False)
    assignment_date = Column(DateTime, default=func.now(), nullable=False)  # When assigned to this room
    end_date = Column(DateTime, nullable=True)  # When moved out of this room
    is_active = Column(Boolean, default=True, nullable=False, index=True)  # Current assignment
    notes = Column(String, nullable=True)  # Optional notes about the assignment
    date_created = Column(DateTime, default=func.now())
    date_modified = Column(DateTime, default=func.now(), onupdate=func.now())
    
    # Relationships
    youth = relationship("Youth", back_populates="room_assignments")
