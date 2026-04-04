"""
Knowledge Base models.

Provides structured, searchable articles organised by category and tags.
Supports draft/published/archived lifecycle, role-based visibility,
pinned/featured articles, and author tracking.

Tables:
    kb_categories   – hierarchical article categories
    kb_tags         – flat tag vocabulary
    kb_articles     – the articles themselves
    kb_article_tags – many-to-many junction (article ↔ tag)
"""

from datetime import datetime, timezone

from sqlalchemy import (
    Column, Integer, String, Text, DateTime, Boolean, ForeignKey,
    Index, Table, func,
)
from sqlalchemy.orm import relationship

from app.database import Base
from app.models.mixins import SoftDeleteMixin


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


# ── Many-to-many: articles ↔ tags ─────────────────────────────────
kb_article_tags = Table(
    "kb_article_tags",
    Base.metadata,
    Column(
        "article_id",
        Integer,
        ForeignKey("kb_articles.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "tag_id",
        Integer,
        ForeignKey("kb_tags.id", ondelete="CASCADE"),
        primary_key=True,
    ),
)


class KBCategory(Base):
    """A hierarchical grouping for knowledge-base articles."""

    __tablename__ = "kb_categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, unique=True)
    slug = Column(String(120), nullable=False, unique=True, index=True)
    description = Column(Text)
    icon = Column(String(50))  # MUI icon name, e.g. "Policy", "Help"
    sort_order = Column(Integer, default=0)
    parent_id = Column(
        Integer,
        ForeignKey("kb_categories.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # ── Timestamps ────────────────────────────────────────────
    created_at = Column(
        DateTime(timezone=True), default=_utcnow, server_default=func.now(),
    )
    updated_at = Column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow,
        server_default=func.now(),
    )

    # ── Relationships ─────────────────────────────────────────
    parent = relationship(
        "KBCategory", remote_side=[id], back_populates="children",
    )
    children = relationship(
        "KBCategory", back_populates="parent", cascade="all, delete-orphan",
    )
    articles = relationship(
        "KBArticle", back_populates="category", cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<KBCategory {self.id}: {self.name}>"


class KBTag(Base):
    """A lightweight label that can be attached to many articles."""

    __tablename__ = "kb_tags"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(60), nullable=False, unique=True)
    slug = Column(String(80), nullable=False, unique=True, index=True)

    # ── Timestamps ────────────────────────────────────────────
    created_at = Column(
        DateTime(timezone=True), default=_utcnow, server_default=func.now(),
    )

    # ── Relationships ─────────────────────────────────────────
    articles = relationship(
        "KBArticle",
        secondary=kb_article_tags,
        back_populates="tags",
    )

    def __repr__(self) -> str:
        return f"<KBTag {self.id}: {self.name}>"


class KBArticle(SoftDeleteMixin, Base):
    """A knowledge-base article with full-text search support."""

    __tablename__ = "kb_articles"

    id = Column(Integer, primary_key=True, index=True)

    # ── Content ───────────────────────────────────────────────
    title = Column(String(255), nullable=False, index=True)
    slug = Column(String(280), nullable=False, unique=True, index=True)
    summary = Column(String(500))  # short teaser / excerpt
    content = Column(Text, nullable=False)  # markdown body
    content_format = Column(String(20), default="markdown")  # "markdown" | "html"

    # ── Classification ────────────────────────────────────────
    category_id = Column(
        Integer,
        ForeignKey("kb_categories.id", ondelete="SET NULL"),
        index=True,
    )

    # ── Status & visibility ───────────────────────────────────
    status = Column(String(20), default="draft", index=True)  # draft | published | archived
    visibility = Column(String(20), default="all", index=True)  # all | admin_only
    is_featured = Column(Boolean, default=False)
    is_pinned = Column(Boolean, default=False)

    # ── Metrics ───────────────────────────────────────────────
    view_count = Column(Integer, default=0)
    helpful_count = Column(Integer, default=0)
    not_helpful_count = Column(Integer, default=0)

    # ── Ownership ─────────────────────────────────────────────
    created_by_user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        index=True,
    )
    updated_by_user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
    )

    # ── Timestamps ────────────────────────────────────────────
    created_at = Column(
        DateTime(timezone=True), default=_utcnow, server_default=func.now(),
    )
    updated_at = Column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow,
        server_default=func.now(),
    )
    published_at = Column(DateTime(timezone=True))

    # ── Relationships ─────────────────────────────────────────
    category = relationship("KBCategory", back_populates="articles")
    tags = relationship(
        "KBTag",
        secondary=kb_article_tags,
        back_populates="articles",
    )
    created_by = relationship(
        "User", foreign_keys=[created_by_user_id],
    )
    updated_by = relationship(
        "User", foreign_keys=[updated_by_user_id],
    )

    # ── Composite indexes ─────────────────────────────────────
    __table_args__ = (
        Index("ix_kb_articles_status_pinned", "status", "is_pinned"),
        Index("ix_kb_articles_category_status", "category_id", "status"),
    )

    def __repr__(self) -> str:
        return f"<KBArticle {self.id}: {self.title}>"
