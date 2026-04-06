"""
Pydantic schemas for AuditConfig and audit execution.
"""
from pydantic import BaseModel, Field
from typing import Optional, Literal
from datetime import datetime


# ── Rule schemas ─────────────────────────────────────────────────

class AuditRule(BaseModel):
    """A single audit rule."""
    id: str = Field(..., max_length=50, description="Unique rule ID within config")
    rule_type: Literal["required_file", "required_folder", "min_count", "no_empty_folder", "file_extension"]
    path_scope: str = Field(
        default="",
        max_length=500,
        description="Subfolder path to scope the rule to, e.g. 'Legal Documents'. Empty = entire tree.",
    )
    pattern: str = Field(
        default="",
        max_length=500,
        description="Filename pattern with placeholders: {first_initial}, {first_name}, {last_name}, {descriptor}, {date}, {any}",
    )
    descriptor: str = Field(
        default="",
        max_length=255,
        description="Value for {descriptor} placeholder, e.g. 'Progress Note'",
    )
    min_count: int = Field(default=1, ge=1, description="For min_count / file_extension rules: minimum number of matches")
    label: str = Field(
        default="",
        max_length=255,
        description="Human-readable label for this rule",
    )
    file_ext: str = Field(
        default="",
        max_length=20,
        description="Optional file extension filter, e.g. 'pdf', 'docx'. Applied on top of pattern matching.",
    )
    check_subfolders: bool = Field(
        default=False,
        description="For no_empty_folder: also verify immediate subfolders are non-empty",
    )


# ── Config CRUD schemas ──────────────────────────────────────────

class AuditConfigCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=500)
    rules: list[AuditRule] = Field(default_factory=list)


class AuditConfigUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=500)
    rules: Optional[list[AuditRule]] = None


class AuditConfigResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    rules: list[AuditRule]
    date_created: datetime
    date_modified: datetime

    model_config = {"from_attributes": True}


class AuditConfigSummary(BaseModel):
    """Lightweight version for list views."""
    id: int
    name: str
    description: Optional[str] = None
    rule_count: int
    date_modified: datetime

    model_config = {"from_attributes": True}


# ── Audit execution schemas ──────────────────────────────────────

class AuditResultItem(BaseModel):
    rule_id: str
    rule_type: str
    label: str
    path_scope: str
    pattern: str
    expected: str
    passed: bool
    found_count: int
    matched_files: list[str]


class AuditRunRequest(BaseModel):
    config_id: int
    snapshot_id: int


class AuditRunResponse(BaseModel):
    youth_name: str
    config_name: str
    snapshot_label: str
    total_rules: int
    passed: int
    failed: int
    results: list[AuditResultItem]
