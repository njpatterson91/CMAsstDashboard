"""
Token Blocklist — stores revoked JWTs so they can't be reused.

Entries are keyed by the token's JTI (JWT ID) claim and include
the expiry timestamp so a periodic cleanup job can purge stale rows.
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, Index

from app.database import Base


class TokenBlocklist(Base):
    __tablename__ = "token_blocklist"

    id = Column(Integer, primary_key=True, autoincrement=True)
    jti = Column(String(36), unique=True, nullable=False, index=True)
    token_type = Column(String(10), nullable=False)          # "access" | "refresh"
    user_email = Column(String(255), nullable=False)
    revoked_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    expires_at = Column(DateTime, nullable=False)            # for cleanup

    __table_args__ = (
        Index("ix_token_blocklist_expires_at", "expires_at"),
    )
