"""
Pydantic Schemas

This package contains all Pydantic schemas organized by domain.
Import schemas from this module to use them in your application.

Example:
    from app.schemas import YouthCreate, YouthResponse, StaffResponse
"""

# Auth schemas
from app.schemas.auth import UserLogin, Token, TokenData

# Staff schemas
from app.schemas.staff import (
    StaffBase, StaffCreate, StaffUpdate, StaffResponse,
    ContractorBase, ContractorCreate, ContractorUpdate, ContractorResponse,
    JSWBase, JSWCreate, JSWUpdate, JSWResponse
)

# Youth schemas
from app.schemas.youth import (
    YouthBase, YouthCreate, YouthUpdate, YouthResponse, YouthDetail
)

# Writeup schemas
from app.schemas.writeup import (
    OffenseCategoryBase, OffenseCategoryCreate, OffenseCategoryUpdate, OffenseCategoryResponse,
    ResidentResponseBase, ResidentResponseCreate, ResidentResponseResponse,
    DisciplinaryBoardOutcomeBase, DisciplinaryBoardOutcomeCreate, DisciplinaryBoardOutcomeResponse,
    WriteupBase, WriteupCreate, WriteupUpdate, WriteupResponse, WriteupDetail
)

# Visitation schemas
from app.schemas.visitation import (
    ApprovedVisitorBase, ApprovedVisitorCreate, ApprovedVisitorUpdate, ApprovedVisitorResponse,
    VisitationBase, VisitationCreate, VisitationUpdate, VisitationResponse
)

# Room assignment schemas
from app.schemas.room_assignment import (
    RoomAssignmentBase, RoomAssignmentCreate, RoomAssignmentUpdate, RoomAssignmentResponse
)

# SIR schemas
from app.schemas.sir import (
    SIRBase, SIRCreate, SIRUpdate, SIRResponse
)

# Note schemas
from app.schemas.note import (
    NoteBase, NoteCreate, NoteUpdate, NoteResponse, NoteWithRelations
)

# Rebuild models with forward references (required for Pydantic v2)
# This resolves TYPE_CHECKING forward references after all models are imported
YouthDetail.model_rebuild()
WriteupDetail.model_rebuild()


# Export all schemas
__all__ = [
    # Auth
    "UserLogin", "Token", "TokenData",
    # Staff
    "StaffBase", "StaffCreate", "StaffUpdate", "StaffResponse",
    "ContractorBase", "ContractorCreate", "ContractorUpdate", "ContractorResponse",
    "JSWBase", "JSWCreate", "JSWUpdate", "JSWResponse",
    # Youth
    "YouthBase", "YouthCreate", "YouthUpdate", "YouthResponse", "YouthDetail",
    # Writeup
    "OffenseCategoryBase", "OffenseCategoryCreate", "OffenseCategoryUpdate", "OffenseCategoryResponse",
    "ResidentResponseBase", "ResidentResponseCreate", "ResidentResponseResponse",
    "DisciplinaryBoardOutcomeBase", "DisciplinaryBoardOutcomeCreate", "DisciplinaryBoardOutcomeResponse",
    "WriteupBase", "WriteupCreate", "WriteupUpdate", "WriteupResponse", "WriteupDetail",
    # Visitation
    "ApprovedVisitorBase", "ApprovedVisitorCreate", "ApprovedVisitorUpdate", "ApprovedVisitorResponse",
    "VisitationBase", "VisitationCreate", "VisitationUpdate", "VisitationResponse",
    # Room Assignment
    "RoomAssignmentBase", "RoomAssignmentCreate", "RoomAssignmentUpdate", "RoomAssignmentResponse",
    # SIR
    "SIRBase", "SIRCreate", "SIRUpdate", "SIRResponse",
    # Note
    "NoteBase", "NoteCreate", "NoteUpdate", "NoteResponse", "NoteWithRelations",
]
