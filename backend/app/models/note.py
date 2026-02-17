from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base


class Note(Base):
    __tablename__ = "notes"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    content = Column(Text)
    
    # Scheduling fields
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime)
    all_day = Column(Boolean, default=False)
    
    # Recurrence fields
    is_recurring = Column(Boolean, default=False)
    recurrence_pattern = Column(String(50))  # daily, weekly, monthly, yearly
    recurrence_interval = Column(Integer, default=1)  # every X days/weeks/months
    recurrence_end_date = Column(DateTime)  # when to stop recurring
    recurrence_days_of_week = Column(String(50))  # comma-separated: 0,1,2 for Sun,Mon,Tue
    
    # Reminder fields
    has_reminder = Column(Boolean, default=False)
    reminder_minutes_before = Column(Integer)  # minutes before start_date
    reminder_sent = Column(Boolean, default=False)
    
    # Categorization
    category = Column(String(100))  # work, personal, meeting, task, etc.
    priority = Column(String(20), default='medium')  # low, medium, high, urgent
    
    # Assignment (optional - can assign to staff or youth)
    assigned_to_staff_id = Column(Integer, ForeignKey('staff.id'))
    assigned_to_youth_id = Column(Integer, ForeignKey('youth.id'))
    
    # Status
    status = Column(String(50), default='active')  # active, completed, cancelled
    is_completed = Column(Boolean, default=False)
    completed_at = Column(DateTime)
    
    # Metadata
    created_by_id = Column(Integer, ForeignKey('staff.id'))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    created_by = relationship("Staff", foreign_keys=[created_by_id])
    assigned_to_staff = relationship("Staff", foreign_keys=[assigned_to_staff_id])
    assigned_to_youth = relationship("Youth", foreign_keys=[assigned_to_youth_id])
