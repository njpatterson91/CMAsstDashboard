from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class NoteBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    content: Optional[str] = None
    
    # Scheduling
    start_date: datetime
    end_date: Optional[datetime] = None
    all_day: bool = False
    
    # Recurrence
    is_recurring: bool = False
    recurrence_pattern: Optional[str] = None  # daily, weekly, monthly, yearly
    recurrence_interval: int = 1
    recurrence_end_date: Optional[datetime] = None
    recurrence_days_of_week: Optional[str] = None  # comma-separated: 0,1,2
    
    # Reminder
    has_reminder: bool = False
    reminder_minutes_before: Optional[int] = None
    
    # Categorization
    category: Optional[str] = None
    priority: str = 'medium'  # low, medium, high, urgent
    
    # Assignment
    assigned_to_staff_id: Optional[int] = None
    assigned_to_youth_id: Optional[int] = None
    
    # Status
    status: str = 'active'
    is_completed: bool = False


class NoteCreate(NoteBase):
    created_by_id: int


class NoteUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    content: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    all_day: Optional[bool] = None
    is_recurring: Optional[bool] = None
    recurrence_pattern: Optional[str] = None
    recurrence_interval: Optional[int] = None
    recurrence_end_date: Optional[datetime] = None
    recurrence_days_of_week: Optional[str] = None
    has_reminder: Optional[bool] = None
    reminder_minutes_before: Optional[int] = None
    category: Optional[str] = None
    priority: Optional[str] = None
    assigned_to_staff_id: Optional[int] = None
    assigned_to_youth_id: Optional[int] = None
    status: Optional[str] = None
    is_completed: Optional[bool] = None


class NoteResponse(NoteBase):
    id: int
    created_by_id: int
    created_at: datetime
    updated_at: datetime
    reminder_sent: bool
    completed_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class NoteWithRelations(NoteResponse):
    """Note with related staff/youth information"""
    created_by: Optional[dict] = None
    assigned_to_staff: Optional[dict] = None
    assigned_to_youth: Optional[dict] = None
    
    class Config:
        from_attributes = True
