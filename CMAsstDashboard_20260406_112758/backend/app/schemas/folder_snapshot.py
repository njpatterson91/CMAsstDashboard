"""
Pydantic schemas for FolderSnapshot.
"""
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class FolderSnapshotCreate(BaseModel):
    youth_id: int
    label: Optional[str] = Field(None, max_length=255)
    raw_paths: str = Field(..., min_length=1, max_length=100000)
    tree_json: str = Field(..., min_length=2, max_length=500000)


class FolderSnapshotResponse(BaseModel):
    id: int
    youth_id: int
    label: Optional[str] = None
    raw_paths: str
    tree_json: str
    date_created: datetime

    model_config = {"from_attributes": True}


class FolderSnapshotSummary(BaseModel):
    """Lightweight version without raw_paths / tree_json for list views."""
    id: int
    youth_id: int
    label: Optional[str] = None
    date_created: datetime
    path_count: int = 0  # computed field

    model_config = {"from_attributes": True}
