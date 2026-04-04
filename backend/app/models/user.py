"""
User model — authentication, authorization, and per-user feature flags.
"""
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Table
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from sqlalchemy import DateTime
from app.database import Base
from app.models.enums import UserRole


# ── Feature definitions ────────────────────────────────────────────
# Each feature maps to an area of the app that can be toggled per user.
# The key is stored in the DB; the label is for the admin UI.
ALL_FEATURES: dict[str, str] = {
    "dashboard":           "Dashboard",
    "youth":               "Youth Tracking",
    "staff":               "Staff Management",
    "jsw":                 "JSW Management",
    "contractors":         "Contractor Management",
    "writeups":            "Writeups",
    "writeup_queue":       "Writeup Queue",
    "writeup_analytics":   "Writeup Analytics",
    "dboard_upload":       "D-Board Upload",
    "point_totals":        "Point Totals",
    "sirs":                "SIRs",
    "visitations":         "Visitations",
    "approved_visitors":   "Approved Visitors",
    "pending_approval":    "Pending Approval",
    "dorm_assignments":    "Dorm Assignments",
    "audit":               "Audit Tool",
    "notes":               "Planner / Notes",
    "phase_timeline":      "Phase Timeline",
    "reports":             "Reports",
    "admin":               "Admin Panel",
    "spreadsheets":        "Spreadsheets",
    "knowledge_base":      "Knowledge Base",
}


# ── Junction table: users ↔ disabled features ─────────────────────
user_disabled_features = Table(
    "user_disabled_features",
    Base.metadata,
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("feature_key", String, primary_key=True),
)


# ── User model ─────────────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, nullable=False, index=True)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    role = Column(String, nullable=False, default=UserRole.USER.value)  # see UserRole enum
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    # Relationship — only stores features that are DISABLED for this user.
    # If a feature key is NOT in this list the user has access.
    disabled_features_rel = relationship(
        "DisabledFeature",
        back_populates="user",
        cascade="all, delete-orphan",
        lazy="joined",
    )

    @property
    def disabled_features(self) -> list[str]:
        return [df.feature_key for df in self.disabled_features_rel]

    @property
    def enabled_features(self) -> list[str]:
        disabled = set(self.disabled_features)
        return [k for k in ALL_FEATURES if k not in disabled]

    def has_feature(self, feature_key: str) -> bool:
        """Return True if the user has access to *feature_key*."""
        if self.role == "admin":
            return True
        return feature_key not in set(self.disabled_features)


class DisabledFeature(Base):
    """Stores one disabled feature per user row."""
    __tablename__ = "user_disabled_features"
    __table_args__ = {"extend_existing": True}

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    feature_key = Column(String, primary_key=True)

    user = relationship("User", back_populates="disabled_features_rel")
