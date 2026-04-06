"""
AuditConfig model - stores named audit configurations with rules as JSON.
"""
from sqlalchemy import Column, Integer, String, Text, DateTime, func
from app.database import Base


class AuditConfig(Base):
    __tablename__ = "audit_configs"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, unique=True)
    description = Column(String(500), nullable=True)
    rules_json = Column(Text, nullable=False)  # JSON array of rule objects
    date_created = Column(DateTime, server_default=func.now(), nullable=False)
    date_modified = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)
