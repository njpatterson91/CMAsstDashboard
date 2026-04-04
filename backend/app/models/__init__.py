"""
Database Models

This package contains all SQLAlchemy ORM models organized by domain.
Import all models from this module to use them in your application.

Example:
    from app.models import Youth, Staff, Writeup
"""

# Import enums first
from app.models.enums import (
    OffenseCategoryType,
    ResidentResponseType,
    DisciplinaryBoardOutcomeType,
    SecurityLevel,
    WriteupStatus,
    SIRStatus,
    SIRSeverity,
    NoteStatus,
    NotePriority,
    NoteCategory,
    ApprovedVisitorStatus,
    DormName,
    DORM_CONFIG,
    DormInfo,
)

# Import models (order matters due to relationships)
from app.models.user import User, DisabledFeature, ALL_FEATURES
from app.models.staff import Staff, Contractor, JSW
from app.models.youth import Youth
from app.models.writeup import OffenseCategory, ResidentResponse, DisciplinaryBoardOutcome, Writeup
from app.models.visitation import ApprovedVisitor, Visitation
from app.models.room_assignment import RoomAssignment
from app.models.sir import SIR
from app.models.note import Note
from app.models.phase_record import PhaseRecord
from app.models.folder_snapshot import FolderSnapshot
from app.models.audit_config import AuditConfig
from app.models.token_blocklist import TokenBlocklist
from app.models.spreadsheet import (
    Spreadsheet, SpreadsheetColumn, SpreadsheetGroup,
    SpreadsheetRow, SpreadsheetCell, CellComment,
)
from app.models.knowledge_base import (
    KBCategory, KBTag, KBArticle, kb_article_tags,
)
from app.models.audit_log import AuditLog
from app.models.mixins import SoftDeleteMixin

# Export all models and enums
__all__ = [
    # Enums
    "OffenseCategoryType",
    "ResidentResponseType",
    "DisciplinaryBoardOutcomeType",
    "SecurityLevel",
    "WriteupStatus",
    "SIRStatus",
    "SIRSeverity",
    "NoteStatus",
    "NotePriority",
    "NoteCategory",
    "ApprovedVisitorStatus",
    "DormName",
    "DORM_CONFIG",
    "DormInfo",
    # Staff models
    "Staff",
    "Contractor",
    "JSW",
    # Youth model
    "Youth",
    # Writeup models
    "OffenseCategory",
    "ResidentResponse",
    "DisciplinaryBoardOutcome",
    "Writeup",
    # Visitation models
    "ApprovedVisitor",
    "Visitation",
    # Room assignment model
    "RoomAssignment",
    # SIR model
    "SIR",
    # Note model
    "Note",
    # Phase record model
    "PhaseRecord",
    # Folder snapshot model
    "FolderSnapshot",
    # Audit config model
    "AuditConfig",
    # Token blocklist model
    "TokenBlocklist",
    # Spreadsheet models
    "Spreadsheet",
    "SpreadsheetColumn",
    "SpreadsheetGroup",
    "SpreadsheetRow",
    "SpreadsheetCell",
    "CellComment",
    # Knowledge Base models
    "KBCategory",
    "KBTag",
    "KBArticle",
    "kb_article_tags",
    # Audit log
    "AuditLog",
    # Mixins
    "SoftDeleteMixin",
]
