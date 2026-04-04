"""
SoftDeleteMixin — adds soft‑delete columns and helpers to SQLAlchemy models.

Usage:
    class Youth(SoftDeleteMixin, Base):
        __tablename__ = "youth"
        ...
"""
from sqlalchemy import Column, DateTime, Integer, Boolean
from sqlalchemy.sql import func


class SoftDeleteMixin:
    """Mixin that adds soft-delete support to a model."""
    is_deleted = Column(Boolean, default=False, nullable=False, server_default="0", index=True)
    deleted_at = Column(DateTime, nullable=True)
    deleted_by = Column(Integer, nullable=True)  # FK to user who deleted

    def soft_delete(self, user_id: int | None = None) -> None:
        """Mark this record as deleted."""
        self.is_deleted = True
        self.deleted_at = func.now()
        if user_id is not None:
            self.deleted_by = user_id

    def restore(self) -> None:
        """Restore a soft-deleted record."""
        self.is_deleted = False
        self.deleted_at = None
        self.deleted_by = None
