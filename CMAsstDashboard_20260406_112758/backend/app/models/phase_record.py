from sqlalchemy import Column, Integer, String, Float, Date, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class PhaseRecord(Base):
    """
    Phase timeline data for youth.
    Linked to youth table via youth_id foreign key.
    """
    __tablename__ = "phase_records"

    id = Column(Integer, primary_key=True, index=True)
    
    # Foreign key to youth table
    youth_id = Column(Integer, ForeignKey("youth.id", ondelete="CASCADE"), nullable=False, index=True)
    
    # Youth information (kept for backward compatibility, but youth_id is source of truth)
    youth_name = Column(String(255), nullable=False, index=True)
    
    # Security type
    security_type = Column(String(50), nullable=False, index=True)  # "Staff Secure" or "Hardware Secure"
    
    # Points data
    points_lost = Column(Float, default=0)
    points_received = Column(Float, default=0)
    points_possible = Column(Float, default=0)
    percent = Column(Float, default=0)
    
    # Phase information
    phase = Column(String(50), nullable=True)
    date_off_red = Column(Date, nullable=True)
    
    # Week information
    week_start = Column(Date, nullable=True, index=True)
    week_end = Column(Date, nullable=True)
    
    # Running totals (calculated)
    running_received = Column(Float, default=0)
    running_lost = Column(Float, default=0)
    
    # Source tracking
    source_file = Column(String(255), nullable=True)
    title = Column(Text, nullable=True)  # Original sheet title
    
    # Upload tracking
    upload_batch_id = Column(String(50), nullable=True, index=True)  # UUID to group records from same upload
    
    # Timestamps
    date_created = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    
    # Relationships
    youth = relationship("Youth", back_populates="phase_records")
    
    def __repr__(self):
        return f"<PhaseRecord(id={self.id}, youth_id={self.youth_id}, youth={self.youth_name}, week={self.week_start})>"
