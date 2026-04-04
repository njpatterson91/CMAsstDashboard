from pydantic import BaseModel, Field
from datetime import date
from typing import Optional, List


class PhaseRecordBase(BaseModel):
    youth_name: str = Field(..., max_length=200)
    security_type: str = Field(..., max_length=50)
    points_lost: Optional[float] = 0
    points_received: Optional[float] = 0
    points_possible: Optional[float] = 0
    percent: Optional[float] = 0
    phase: Optional[str] = Field(None, max_length=50)
    date_off_red: Optional[date] = None
    week_start: Optional[date] = None
    week_end: Optional[date] = None
    source_file: Optional[str] = Field(None, max_length=500)
    title: Optional[str] = Field(None, max_length=255)


class PhaseRecordWithTotals(PhaseRecordBase):
    running_received: Optional[float] = 0
    running_lost: Optional[float] = 0


class PhaseTimelineResponse(BaseModel):
    records: List[PhaseRecordWithTotals]
    youth_names: List[str]
    security_types: List[str]
    warnings: Optional[List[str]] = []
    total_records: Optional[int] = 0
    youth_count: Optional[int] = 0


class PhaseTimelineFilter(BaseModel):
    youth_name: Optional[str] = Field(None, max_length=200)
    security_types: Optional[List[str]] = None
