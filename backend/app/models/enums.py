"""
Database models - Common enums and base types

Single source of truth for all status/category string values used across
the application.  Every enum inherits from (str, enum.Enum) so its `.value`
is the plain string stored in the database.
"""
import enum
from dataclasses import dataclass
from typing import Dict, List


# ──────────────────────────────────────────────
# User roles
# ──────────────────────────────────────────────

class UserRole(str, enum.Enum):
    ADMIN = "admin"
    CASE_MANAGER = "case_manager"
    USER = "user"


# ──────────────────────────────────────────────
# Writeup-related enums (already existed)
# ──────────────────────────────────────────────

class OffenseCategoryType(str, enum.Enum):
    MINOR_OFFENSE = "Minor Offense"
    MAJOR_OFFENSE = "Major Offense"
    MAJOR_OFFENSE_SIR = "Major Offense SIR"


class ResidentResponseType(str, enum.Enum):
    ACCEPTS_RESPONSIBILITY = "Accepts Responsibility"
    NOT_GUILTY = "Pleads Not Guilty"
    REFUSED_TO_SIGN = "Refused to Sign"


class DisciplinaryBoardOutcomeType(str, enum.Enum):
    UPHELD = "Upheld"
    DROPPED = "Dropped"
    REDUCED = "Reduced"


class WriteupStatus(str, enum.Enum):
    DRAFT = "Draft"
    SUBMITTED = "Submitted"
    PENDING_BOARD_REVIEW = "Pending_Board_Review"
    DEFERRED_MISSING_PDF = "Deferred_Missing_PDF"
    CLOSED = "Closed"


# ──────────────────────────────────────────────
# Security
# ──────────────────────────────────────────────

class SecurityLevel(str, enum.Enum):
    HARDWARE_SECURE = "Hardware Secure"
    STAFF_SECURE = "Staff Secure"


# ──────────────────────────────────────────────
# SIR (Serious Incident Report)
# ──────────────────────────────────────────────

class SIRStatus(str, enum.Enum):
    OPEN = "Open"
    IN_PROGRESS = "In Progress"
    UNDER_REVIEW = "Under Review"
    CLOSED = "Closed"


class SIRSeverity(str, enum.Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"


# ──────────────────────────────────────────────
# Notes / Calendar
# ──────────────────────────────────────────────

class NoteStatus(str, enum.Enum):
    ACTIVE = "active"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class NotePriority(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class NoteCategory(str, enum.Enum):
    GENERAL = "general"
    CASE_NOTE = "case_note"
    INCIDENT = "incident"
    FOLLOW_UP = "follow_up"
    MEDICAL = "medical"
    BEHAVIORAL = "behavioral"
    TASK = "task"
    MEETING = "meeting"
    QUICK_NOTE = "quick_note"


# ──────────────────────────────────────────────
# Visitors / Visitation
# ──────────────────────────────────────────────

class ApprovedVisitorStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


# ──────────────────────────────────────────────
# Dorm configuration
# ──────────────────────────────────────────────

class DormName(str, enum.Enum):
    ALPHA = "Alpha"
    BRAVO = "Bravo"
    CHARLIE = "Charlie"
    DELTA = "Delta"


@dataclass(frozen=True)
class DormInfo:
    pods: List[int]
    rooms_per_pod: int
    capacity: int


DORM_CONFIG: Dict[str, DormInfo] = {
    DormName.ALPHA: DormInfo(pods=[1, 2, 3, 4], rooms_per_pod=12, capacity=48),
    DormName.BRAVO: DormInfo(pods=[1, 2, 3, 4], rooms_per_pod=12, capacity=48),
    DormName.CHARLIE: DormInfo(pods=[1, 2], rooms_per_pod=12, capacity=24),
    DormName.DELTA: DormInfo(pods=[1, 2], rooms_per_pod=12, capacity=24),
}
