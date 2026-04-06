"""
Pydantic Schemas

This package contains all Pydantic schemas organized by domain.
Import schemas from this module to use them in your application.

Example:
    from app.schemas import YouthCreate, YouthResponse, StaffResponse
"""

# Auth schemas
from app.schemas.auth import UserLogin, Token, TokenData, UserCreate, UserResponse, UserUpdate, FeatureInfo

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
    WriteupBase, WriteupCreate, WriteupUpdate, WriteupResponse, WriteupDetail,
    WriteupReportItem, YouthReportItem, CaseManagerReportItem, CaseManagerWriteupsReport,
    MatchCompletedPDFRequest
)

# Visitation schemas
from app.schemas.visitation import (
    ApprovedVisitorBase, ApprovedVisitorCreate, ApprovedVisitorUpdate, ApprovedVisitorResponse,
    VisitationBase, VisitationCreate, VisitationUpdate, VisitationResponse
)

# Room assignment schemas
from app.schemas.room_assignment import (
    RoomAssignmentBase, RoomAssignmentCreate, RoomAssignmentUpdate, RoomAssignmentResponse,
    RoomAssignmentHistoryResponse
)

# SIR schemas
from app.schemas.sir import (
    SIRBase, SIRCreate, SIRUpdate, SIRResponse
)

# Note schemas
from app.schemas.note import (
    NoteBase, NoteCreate, NoteUpdate, NoteResponse, NoteWithRelations
)

# Phase Timeline schemas
from app.schemas.phase_timeline import (
    PhaseRecordBase, PhaseRecordWithTotals, PhaseTimelineResponse, PhaseTimelineFilter
)

# Pagination schemas
from app.schemas.pagination import PaginationParams, PaginatedResponse

# Folder snapshot schemas
from app.schemas.folder_snapshot import (
    FolderSnapshotCreate, FolderSnapshotResponse, FolderSnapshotSummary
)

# Audit config schemas
from app.schemas.audit_config import (
    AuditRule, AuditConfigCreate, AuditConfigUpdate, AuditConfigResponse, AuditConfigSummary,
    AuditResultItem, AuditRunRequest, AuditRunResponse
)

# Spreadsheet schemas
from app.schemas.spreadsheet import (
    SpreadsheetCreate, SpreadsheetUpdate, SpreadsheetResponse, SpreadsheetDetail,
    ColumnCreate, ColumnUpdate, ColumnResponse,
    GroupCreate, GroupUpdate, GroupResponse,
    RowCreate, RowResponse, RowWithCells,
    CellUpdate, CellResponse, BulkCellUpdate,
    CommentCreate, CommentUpdate, CommentResponse,
    ReorderPayload,
)

# Rebuild models with forward references (required for Pydantic v2)
# This resolves TYPE_CHECKING forward references after all models are imported
YouthDetail.model_rebuild()
WriteupDetail.model_rebuild()


# Export all schemas
__all__ = [
    # Auth
    "UserLogin", "Token", "TokenData", "UserCreate", "UserResponse", "UserUpdate", "FeatureInfo",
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
    "RoomAssignmentHistoryResponse",
    # SIR
    "SIRBase", "SIRCreate", "SIRUpdate", "SIRResponse",
    # Note
    "NoteBase", "NoteCreate", "NoteUpdate", "NoteResponse", "NoteWithRelations",
    # Phase Timeline
    "PhaseRecordBase", "PhaseRecordWithTotals", "PhaseTimelineResponse", "PhaseTimelineFilter",
    # Pagination
    "PaginationParams", "PaginatedResponse",
    # Audit config
    "AuditRule", "AuditConfigCreate", "AuditConfigUpdate", "AuditConfigResponse", "AuditConfigSummary",
    "AuditResultItem", "AuditRunRequest", "AuditRunResponse",
    # Spreadsheet
    "SpreadsheetCreate", "SpreadsheetUpdate", "SpreadsheetResponse", "SpreadsheetDetail",
    "ColumnCreate", "ColumnUpdate", "ColumnResponse",
    "GroupCreate", "GroupUpdate", "GroupResponse",
    "RowCreate", "RowResponse", "RowWithCells",
    "CellUpdate", "CellResponse", "BulkCellUpdate",
    "CommentCreate", "CommentUpdate", "CommentResponse",
    "ReorderPayload",
]
