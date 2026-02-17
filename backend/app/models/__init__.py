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
    SecurityLevel
)

# Import models (order matters due to relationships)
from app.models.staff import Staff, Contractor, JSW
from app.models.youth import Youth
from app.models.writeup import OffenseCategory, ResidentResponse, DisciplinaryBoardOutcome, Writeup
from app.models.visitation import ApprovedVisitor, Visitation
from app.models.room_assignment import RoomAssignment
from app.models.sir import SIR
from app.models.note import Note

# Export all models and enums
__all__ = [
    # Enums
    "OffenseCategoryType",
    "ResidentResponseType",
    "DisciplinaryBoardOutcomeType",
    "SecurityLevel",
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
]
