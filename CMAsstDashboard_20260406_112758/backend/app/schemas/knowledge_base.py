"""
Pydantic schemas for the Knowledge Base feature.

Follows the project convention:
  - Base   → shared field definitions
  - Create → fields required to create (no id, no timestamps)
  - Update → all fields optional (partial update)
  - Response → mirrors ORM model, includes id + timestamps
"""
from __future__ import annotations

import re
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


# ── Slug helper ────────────────────────────────────────────────────

def _slugify(text: str) -> str:
    """Generate a URL-safe slug from text."""
    slug = text.lower().strip()
    slug = re.sub(r"[^\w\s-]", "", slug)
    slug = re.sub(r"[\s_]+", "-", slug)
    return re.sub(r"-+", "-", slug).strip("-")


# ═══════════════════════════════════════════════════════════════════
# Categories
# ═══════════════════════════════════════════════════════════════════

class KBCategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    icon: Optional[str] = Field(None, max_length=50)
    sort_order: int = 0
    parent_id: Optional[int] = None


class KBCategoryCreate(KBCategoryBase):
    slug: Optional[str] = Field(None, max_length=120)

    @field_validator("slug", mode="before")
    @classmethod
    def auto_slug(cls, v, info):
        if v:
            return _slugify(v)
        name = info.data.get("name")
        return _slugify(name) if name else v


class KBCategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    slug: Optional[str] = Field(None, max_length=120)
    description: Optional[str] = None
    icon: Optional[str] = Field(None, max_length=50)
    sort_order: Optional[int] = None
    parent_id: Optional[int] = None

    @field_validator("slug", mode="before")
    @classmethod
    def clean_slug(cls, v):
        return _slugify(v) if v else v


class KBCategoryResponse(KBCategoryBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    created_at: datetime
    updated_at: datetime


# ═══════════════════════════════════════════════════════════════════
# Tags
# ═══════════════════════════════════════════════════════════════════

class KBTagBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=60)


class KBTagCreate(KBTagBase):
    slug: Optional[str] = Field(None, max_length=80)

    @field_validator("slug", mode="before")
    @classmethod
    def auto_slug(cls, v, info):
        if v:
            return _slugify(v)
        name = info.data.get("name")
        return _slugify(name) if name else v


class KBTagResponse(KBTagBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    created_at: datetime


# ═══════════════════════════════════════════════════════════════════
# Articles
# ═══════════════════════════════════════════════════════════════════

class KBArticleBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    summary: Optional[str] = Field(None, max_length=500)
    content: str = Field(..., min_length=1)
    category_id: Optional[int] = None
    status: str = Field("draft", pattern=r"^(draft|published|archived)$")
    visibility: str = Field("all", pattern=r"^(all|admin_only)$")
    is_featured: bool = False
    is_pinned: bool = False


class KBArticleCreate(KBArticleBase):
    slug: Optional[str] = Field(None, max_length=280)
    tag_ids: list[int] = Field(default_factory=list)

    @field_validator("slug", mode="before")
    @classmethod
    def auto_slug(cls, v, info):
        if v:
            return _slugify(v)
        title = info.data.get("title")
        return _slugify(title) if title else v


class KBArticleUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    slug: Optional[str] = Field(None, max_length=280)
    summary: Optional[str] = Field(None, max_length=500)
    content: Optional[str] = Field(None, min_length=1)
    category_id: Optional[int] = None
    status: Optional[str] = Field(None, pattern=r"^(draft|published|archived)$")
    visibility: Optional[str] = Field(None, pattern=r"^(all|admin_only)$")
    is_featured: Optional[bool] = None
    is_pinned: Optional[bool] = None
    tag_ids: Optional[list[int]] = None

    @field_validator("slug", mode="before")
    @classmethod
    def clean_slug(cls, v):
        return _slugify(v) if v else v


class KBTagSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str


class KBCategorySummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    icon: Optional[str] = None


class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    full_name: Optional[str] = None
    email: str


class KBArticleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    slug: str
    summary: Optional[str] = None
    content: str
    content_format: str = "markdown"
    category_id: Optional[int] = None
    status: str
    visibility: str
    is_featured: bool
    is_pinned: bool
    view_count: int
    helpful_count: int
    not_helpful_count: int
    created_by_user_id: Optional[int] = None
    updated_by_user_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime] = None

    tags: list[KBTagSummary] = []
    category: Optional[KBCategorySummary] = None
    created_by: Optional[UserSummary] = None
    updated_by: Optional[UserSummary] = None


class KBArticleListItem(BaseModel):
    """Lighter version for list views — no full content."""
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    slug: str
    summary: Optional[str] = None
    status: str
    visibility: str
    is_featured: bool
    is_pinned: bool
    view_count: int
    category_id: Optional[int] = None
    created_by_user_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime] = None

    tags: list[KBTagSummary] = []
    category: Optional[KBCategorySummary] = None
    created_by: Optional[UserSummary] = None


# ── Search result ──────────────────────────────────────────────────

class KBSearchResult(BaseModel):
    """A search hit, potentially with highlighted snippets."""
    id: int
    title: str
    slug: str
    summary: Optional[str] = None
    snippet: Optional[str] = None  # highlighted text fragment
    status: str
    tags: list[str] = []
    category_name: Optional[str] = None
    updated_at: Optional[datetime] = None


class KBSearchResponse(BaseModel):
    hits: list[KBSearchResult]
    total: int
    query: str
    processing_time_ms: Optional[int] = None
