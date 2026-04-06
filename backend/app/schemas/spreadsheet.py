"""
Pydantic schemas for the collaborative spreadsheet feature.
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Any
from datetime import datetime


# ── Spreadsheet ───────────────────────────────────────────────

class SpreadsheetBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None


class SpreadsheetCreate(SpreadsheetBase):
    pass


class SpreadsheetUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None


class SpreadsheetResponse(SpreadsheetBase):
    id: int
    created_by_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)


# ── Column ────────────────────────────────────────────────────

class ColumnBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    column_type: str = Field("text", pattern=r"^(text|number|date|dropdown|person|status|formula)$")
    width: int = Field(150, ge=50, le=800)
    config: Optional[str] = None  # JSON string


class ColumnCreate(ColumnBase):
    position: Optional[int] = None  # auto-assign if not given


class ColumnUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    column_type: Optional[str] = Field(None, pattern=r"^(text|number|date|dropdown|person|status|formula)$")
    width: Optional[int] = Field(None, ge=50, le=800)
    config: Optional[str] = None
    position: Optional[int] = None


class ColumnResponse(ColumnBase):
    id: int
    spreadsheet_id: int
    position: int
    model_config = ConfigDict(from_attributes=True)


# ── Group ─────────────────────────────────────────────────────

class GroupBase(BaseModel):
    name: str = Field("New Group", min_length=1, max_length=255)
    color: str = Field("#579BFC", pattern=r"^#[0-9A-Fa-f]{6}$")
    is_collapsed: bool = False


class GroupCreate(GroupBase):
    position: Optional[int] = None


class GroupUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    color: Optional[str] = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$")
    is_collapsed: Optional[bool] = None
    position: Optional[int] = None


class GroupResponse(GroupBase):
    id: int
    spreadsheet_id: int
    position: int
    model_config = ConfigDict(from_attributes=True)


# ── Row ───────────────────────────────────────────────────────

class RowCreate(BaseModel):
    group_id: Optional[int] = None
    parent_row_id: Optional[int] = None
    position: Optional[int] = None


class RowUpdate(BaseModel):
    group_id: Optional[int] = None
    position: Optional[int] = None


class RowResponse(BaseModel):
    id: int
    spreadsheet_id: int
    group_id: Optional[int] = None
    parent_row_id: Optional[int] = None
    position: int
    created_by_id: Optional[int] = None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


# ── Cell ──────────────────────────────────────────────────────

class CellUpdate(BaseModel):
    row_id: int
    column_id: int
    value_text: Optional[str] = None
    value_number: Optional[float] = None
    value_date: Optional[datetime] = None


class CellResponse(BaseModel):
    id: int
    row_id: int
    column_id: int
    value_text: Optional[str] = None
    value_number: Optional[float] = None
    value_date: Optional[datetime] = None
    computed_value: Optional[str] = None
    updated_by_id: Optional[int] = None
    updated_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)


class BulkCellUpdate(BaseModel):
    updates: list[CellUpdate]


# ── Comment ───────────────────────────────────────────────────

class CommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000)


class CommentUpdate(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000)


class CommentResponse(BaseModel):
    id: int
    cell_id: int
    user_id: int
    content: str
    created_at: datetime
    updated_at: datetime
    user_name: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


# ── Full detail (initial sheet load) ─────────────────────────

class RowWithCells(RowResponse):
    cells: list[CellResponse] = []


class SpreadsheetDetail(SpreadsheetResponse):
    columns: list[ColumnResponse] = []
    groups: list[GroupResponse] = []
    rows: list[RowWithCells] = []


# ── Reorder payloads ─────────────────────────────────────────

class ReorderPayload(BaseModel):
    ordered_ids: list[int]
