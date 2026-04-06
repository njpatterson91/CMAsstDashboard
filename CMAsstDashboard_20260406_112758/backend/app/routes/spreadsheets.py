"""
REST API routes for the collaborative spreadsheet feature.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.utils.auth import get_current_user, require_feature
from app.models.user import User
from app.schemas.spreadsheet import (
    SpreadsheetCreate, SpreadsheetUpdate, SpreadsheetResponse, SpreadsheetDetail,
    ColumnCreate, ColumnUpdate, ColumnResponse,
    GroupCreate, GroupUpdate, GroupResponse,
    RowCreate, RowUpdate, RowResponse, RowWithCells,
    CellUpdate, CellResponse, BulkCellUpdate,
    CommentCreate, CommentUpdate, CommentResponse,
    ReorderPayload,
)
from app.services.spreadsheet_service import SpreadsheetService

router = APIRouter()

_require_spreadsheets = require_feature("spreadsheets")


# ── Sheet CRUD ────────────────────────────────────────────────

@router.get("/", response_model=List[SpreadsheetResponse])
async def list_spreadsheets(
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    return SpreadsheetService.list(db, limit=1000)


@router.post("/", response_model=SpreadsheetResponse, status_code=201)
async def create_spreadsheet(
    data: SpreadsheetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    from app.models.spreadsheet import Spreadsheet, SpreadsheetColumn, SpreadsheetGroup, SpreadsheetRow, SpreadsheetCell
    sheet = Spreadsheet(
        name=data.name,
        description=data.description,
        created_by_id=current_user.id,
    )
    db.add(sheet)
    db.flush()  # Get sheet.id

    # Auto-create default group
    group = SpreadsheetGroup(
        spreadsheet_id=sheet.id,
        name="Group 1",
        position=0,
        color="#0073ea",
    )
    db.add(group)
    db.flush()

    # Auto-create default columns (like Monday.com)
    default_columns = [
        SpreadsheetColumn(spreadsheet_id=sheet.id, name="Item", column_type="text", position=0, width=250),
        SpreadsheetColumn(spreadsheet_id=sheet.id, name="Status", column_type="status", position=1, width=140,
                          config='{"options":[{"label":"Working on it","color":"#fdab3d"},{"label":"Done","color":"#00c875"},{"label":"Stuck","color":"#e2445c"},{"label":"Not Started","color":"#c4c4c4"}]}'),
        SpreadsheetColumn(spreadsheet_id=sheet.id, name="Person", column_type="person", position=2, width=150),
        SpreadsheetColumn(spreadsheet_id=sheet.id, name="Date", column_type="date", position=3, width=130),
    ]
    db.add_all(default_columns)
    db.flush()

    # Auto-create a first row with empty cells for each column
    row = SpreadsheetRow(
        spreadsheet_id=sheet.id,
        group_id=group.id,
        position=0,
        created_by_id=current_user.id,
    )
    db.add(row)
    db.flush()

    for col in default_columns:
        cell = SpreadsheetCell(row_id=row.id, column_id=col.id)
        db.add(cell)

    db.commit()
    db.refresh(sheet)
    return sheet


@router.get("/{sheet_id}", response_model=SpreadsheetDetail)
async def get_spreadsheet(
    sheet_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    return SpreadsheetService.get_full_sheet(db, sheet_id)


@router.put("/{sheet_id}", response_model=SpreadsheetResponse)
async def update_spreadsheet(
    sheet_id: int,
    data: SpreadsheetUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    return SpreadsheetService.update(db, sheet_id, data)


@router.delete("/{sheet_id}")
async def delete_spreadsheet(
    sheet_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    SpreadsheetService.delete(db, sheet_id)
    return {"message": "Spreadsheet deleted"}


# ── Column CRUD ───────────────────────────────────────────────

@router.post("/{sheet_id}/columns", response_model=ColumnResponse, status_code=201)
async def create_column(
    sheet_id: int,
    data: ColumnCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    return SpreadsheetService.create_column(db, sheet_id, data)


@router.put("/{sheet_id}/columns/{col_id}", response_model=ColumnResponse)
async def update_column(
    sheet_id: int, col_id: int,
    data: ColumnUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    return SpreadsheetService.update_column(db, sheet_id, col_id, data)


@router.delete("/{sheet_id}/columns/{col_id}")
async def delete_column(
    sheet_id: int, col_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    SpreadsheetService.delete_column(db, sheet_id, col_id)
    return {"message": "Column deleted"}


@router.put("/{sheet_id}/columns/reorder")
async def reorder_columns(
    sheet_id: int,
    data: ReorderPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    SpreadsheetService.reorder_columns(db, sheet_id, data.ordered_ids)
    return {"message": "Columns reordered"}


# ── Group CRUD ────────────────────────────────────────────────

@router.post("/{sheet_id}/groups", response_model=GroupResponse, status_code=201)
async def create_group(
    sheet_id: int,
    data: GroupCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    return SpreadsheetService.create_group(db, sheet_id, data)


@router.put("/{sheet_id}/groups/{group_id}", response_model=GroupResponse)
async def update_group(
    sheet_id: int, group_id: int,
    data: GroupUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    return SpreadsheetService.update_group(db, sheet_id, group_id, data)


@router.delete("/{sheet_id}/groups/{group_id}")
async def delete_group(
    sheet_id: int, group_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    SpreadsheetService.delete_group(db, sheet_id, group_id)
    return {"message": "Group deleted"}


# ── Row CRUD ──────────────────────────────────────────────────

@router.post("/{sheet_id}/rows", response_model=RowResponse, status_code=201)
async def create_row(
    sheet_id: int,
    data: RowCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    return SpreadsheetService.create_row(db, sheet_id, data, user_id=current_user.id)


@router.delete("/{sheet_id}/rows/{row_id}")
async def delete_row(
    sheet_id: int, row_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    SpreadsheetService.delete_row(db, sheet_id, row_id)
    return {"message": "Row deleted"}


@router.put("/{sheet_id}/rows/reorder")
async def reorder_rows(
    sheet_id: int,
    data: ReorderPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    SpreadsheetService.reorder_rows(db, sheet_id, data.ordered_ids)
    return {"message": "Rows reordered"}


@router.put("/{sheet_id}/rows/{row_id}", response_model=RowResponse)
async def update_row(
    sheet_id: int,
    row_id: int,
    data: RowUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    return SpreadsheetService.update_row(db, sheet_id, row_id, group_id=data.group_id, position=data.position)


@router.post("/{sheet_id}/rows/{row_id}/duplicate", response_model=RowResponse, status_code=201)
async def duplicate_row(
    sheet_id: int,
    row_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    return SpreadsheetService.duplicate_row(db, sheet_id, row_id, user_id=current_user.id)


# ── Cell updates ──────────────────────────────────────────────

@router.put("/{sheet_id}/cells", response_model=CellResponse)
async def update_cell(
    sheet_id: int,
    data: CellUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    return SpreadsheetService.update_cell(
        db, sheet_id,
        row_id=data.row_id,
        column_id=data.column_id,
        value_text=data.value_text,
        value_number=data.value_number,
        value_date=data.value_date,
        user_id=current_user.id,
    )


@router.put("/{sheet_id}/cells/bulk", response_model=List[CellResponse])
async def bulk_update_cells(
    sheet_id: int,
    data: BulkCellUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    return SpreadsheetService.bulk_update_cells(
        db, sheet_id, data.updates, user_id=current_user.id,
    )


# ── Comment CRUD ──────────────────────────────────────────────

@router.get("/{sheet_id}/cells/{cell_id}/comments", response_model=List[CommentResponse])
async def list_comments(
    sheet_id: int, cell_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    comments = SpreadsheetService.list_comments(db, cell_id)
    # Enrich with user names
    results = []
    for c in comments:
        data = CommentResponse.model_validate(c)
        if c.user:
            data.user_name = c.user.full_name or c.user.email
        results.append(data)
    return results


@router.post("/{sheet_id}/cells/{cell_id}/comments", response_model=CommentResponse, status_code=201)
async def create_comment(
    sheet_id: int, cell_id: int,
    data: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    comment = SpreadsheetService.create_comment(db, cell_id, current_user.id, data)
    result = CommentResponse.model_validate(comment)
    result.user_name = current_user.full_name or current_user.email
    return result


@router.put("/{sheet_id}/comments/{comment_id}", response_model=CommentResponse)
async def update_comment(
    sheet_id: int, comment_id: int,
    data: CommentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    comment = SpreadsheetService.update_comment(db, comment_id, current_user.id, data)
    result = CommentResponse.model_validate(comment)
    result.user_name = current_user.full_name or current_user.email
    return result


@router.delete("/{sheet_id}/comments/{comment_id}")
async def delete_comment(
    sheet_id: int, comment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(_require_spreadsheets),
):
    is_admin = current_user.role == "admin"
    SpreadsheetService.delete_comment(db, comment_id, current_user.id, is_admin)
    return {"message": "Comment deleted"}
