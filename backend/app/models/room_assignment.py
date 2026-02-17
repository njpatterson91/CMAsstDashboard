"""
Room Assignment model
"""
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base


class RoomAssignment(Base):
    __tablename__ = "room_assignment"
    
    id = Column(Integer, primary_key=True, index=True)
    youth_id = Column(Integer, ForeignKey("youth.id", ondelete="CASCADE"), nullable=False)
    dorm = Column(String, nullable=False)  # Alpha, Bravo, Charlie, Delta
    pod = Column(Integer, nullable=False)
    room_number = Column(Integer, nullable=False)
    assignment_date = Column(DateTime, default=datetime.utcnow)
    date_created = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    youth = relationship("Youth", back_populates="room_assignments")
