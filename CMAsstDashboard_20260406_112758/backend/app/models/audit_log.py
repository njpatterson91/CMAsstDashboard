"""
AuditLog model — records create/update/delete actions on key entities.
"""
from sqlalchemy import Column, Integer, String, DateTime, Text
from sqlalchemy.sql import func
from app.database import Base


class AuditLog(Base):
    __tablename__ = "audit_log"

    id = Column(Integer, primary_key=True, index=True)
    entity_type = Column(String(100), nullable=False, index=True)  # e.g. "Youth", "Writeup"
    entity_id = Column(Integer, nullable=False, index=True)
    action = Column(String(20), nullable=False, index=True)  # "create", "update", "delete", "restore"
    changes = Column(Text, nullable=True)  # JSON: {"field": {"old": ..., "new": ...}}
    user_id = Column(Integer, nullable=True, index=True)
    username = Column(String(100), nullable=True)
    timestamp = Column(DateTime, default=func.now(), nullable=False)
