"""
Spreadsheet service — business logic for spreadsheet CRUD,
cell upserts, and reordering.
"""
from typing import Optional, List, Any
from sqlalchemy.orm import Session, joinedload
from fastapi import HTTPException

from app.services.base import CRUDBase
from app.models.spreadsheet import (
    Spreadsheet, SpreadsheetColumn, SpreadsheetGroup,
    SpreadsheetRow, SpreadsheetCell, CellComment,
)
from app.schemas.spreadsheet import (
    SpreadsheetCreate, SpreadsheetUpdate,
    ColumnCreate, ColumnUpdate,
    GroupCreate, GroupUpdate,
    RowCreate, CellUpdate,
    CommentCreate, CommentUpdate,
)


class SpreadsheetService(CRUDBase[Spreadsheet, SpreadsheetCreate, SpreadsheetUpdate]):
    model = Spreadsheet

    # ── Full sheet load ───────────────────────────────────────

    @classmethod
    def get_full_sheet(cls, db: Session, sheet_id: int) -> Spreadsheet:
        sheet = (
            db.query(Spreadsheet)
            .options(
                joinedload(Spreadsheet.columns),
                joinedload(Spreadsheet.groups),
                joinedload(Spreadsheet.rows).joinedload(SpreadsheetRow.cells),
            )
            .filter(Spreadsheet.id == sheet_id)
            .first()
        )
        if not sheet:
            raise HTTPException(status_code=404, detail="Spreadsheet not found")
        return sheet

    # ── Column CRUD ───────────────────────────────────────────

    @classmethod
    def create_column(cls, db: Session, sheet_id: int, schema: ColumnCreate) -> SpreadsheetColumn:
        cls.get_or_404(db, sheet_id, "Spreadsheet")
        if schema.position is None:
            max_pos = (
                db.query(SpreadsheetColumn.position)
                .filter(SpreadsheetColumn.spreadsheet_id == sheet_id)
                .order_by(SpreadsheetColumn.position.desc())
                .first()
            )
            schema.position = (max_pos[0] + 1) if max_pos else 0
        col = SpreadsheetColumn(spreadsheet_id=sheet_id, **schema.model_dump())
        db.add(col)
        db.commit()
        db.refresh(col)
        return col

    @classmethod
    def update_column(cls, db: Session, sheet_id: int, col_id: int, schema: ColumnUpdate) -> SpreadsheetColumn:
        col = db.query(SpreadsheetColumn).filter(
            SpreadsheetColumn.id == col_id,
            SpreadsheetColumn.spreadsheet_id == sheet_id,
        ).first()
        if not col:
            raise HTTPException(status_code=404, detail="Column not found")
        for field, value in schema.model_dump(exclude_unset=True).items():
            setattr(col, field, value)
        db.commit()
        db.refresh(col)
        return col

    @classmethod
    def delete_column(cls, db: Session, sheet_id: int, col_id: int) -> None:
        col = db.query(SpreadsheetColumn).filter(
            SpreadsheetColumn.id == col_id,
            SpreadsheetColumn.spreadsheet_id == sheet_id,
        ).first()
        if not col:
            raise HTTPException(status_code=404, detail="Column not found")
        db.delete(col)
        db.commit()

    @classmethod
    def reorder_columns(cls, db: Session, sheet_id: int, ordered_ids: List[int]) -> None:
        cls.get_or_404(db, sheet_id, "Spreadsheet")
        for idx, col_id in enumerate(ordered_ids):
            db.query(SpreadsheetColumn).filter(
                SpreadsheetColumn.id == col_id,
                SpreadsheetColumn.spreadsheet_id == sheet_id,
            ).update({"position": idx})
        db.commit()

    # ── Group CRUD ────────────────────────────────────────────

    @classmethod
    def create_group(cls, db: Session, sheet_id: int, schema: GroupCreate) -> SpreadsheetGroup:
        cls.get_or_404(db, sheet_id, "Spreadsheet")
        if schema.position is None:
            max_pos = (
                db.query(SpreadsheetGroup.position)
                .filter(SpreadsheetGroup.spreadsheet_id == sheet_id)
                .order_by(SpreadsheetGroup.position.desc())
                .first()
            )
            schema.position = (max_pos[0] + 1) if max_pos else 0
        group = SpreadsheetGroup(spreadsheet_id=sheet_id, **schema.model_dump())
        db.add(group)
        db.commit()
        db.refresh(group)
        return group

    @classmethod
    def update_group(cls, db: Session, sheet_id: int, group_id: int, schema: GroupUpdate) -> SpreadsheetGroup:
        group = db.query(SpreadsheetGroup).filter(
            SpreadsheetGroup.id == group_id,
            SpreadsheetGroup.spreadsheet_id == sheet_id,
        ).first()
        if not group:
            raise HTTPException(status_code=404, detail="Group not found")
        for field, value in schema.model_dump(exclude_unset=True).items():
            setattr(group, field, value)
        db.commit()
        db.refresh(group)
        return group

    @classmethod
    def delete_group(cls, db: Session, sheet_id: int, group_id: int) -> None:
        group = db.query(SpreadsheetGroup).filter(
            SpreadsheetGroup.id == group_id,
            SpreadsheetGroup.spreadsheet_id == sheet_id,
        ).first()
        if not group:
            raise HTTPException(status_code=404, detail="Group not found")
        # Ungroup rows before deleting the group
        db.query(SpreadsheetRow).filter(
            SpreadsheetRow.group_id == group_id,
        ).update({"group_id": None})
        db.delete(group)
        db.commit()

    # ── Row CRUD ──────────────────────────────────────────────

    @classmethod
    def create_row(cls, db: Session, sheet_id: int, schema: RowCreate, user_id: Optional[int] = None) -> SpreadsheetRow:
        cls.get_or_404(db, sheet_id, "Spreadsheet")
        if schema.position is None:
            max_pos = (
                db.query(SpreadsheetRow.position)
                .filter(SpreadsheetRow.spreadsheet_id == sheet_id)
                .order_by(SpreadsheetRow.position.desc())
                .first()
            )
            schema.position = (max_pos[0] + 1) if max_pos else 0
        row = SpreadsheetRow(
            spreadsheet_id=sheet_id,
            created_by_id=user_id,
            **schema.model_dump(),
        )
        db.add(row)
        db.flush()

        # Auto-create empty cells for every column so the row is immediately visible
        columns = (
            db.query(SpreadsheetColumn)
            .filter(SpreadsheetColumn.spreadsheet_id == sheet_id)
            .all()
        )
        for col in columns:
            cell = SpreadsheetCell(row_id=row.id, column_id=col.id)
            db.add(cell)

        db.commit()
        db.refresh(row)
        return row

    @classmethod
    def delete_row(cls, db: Session, sheet_id: int, row_id: int) -> None:
        row = db.query(SpreadsheetRow).filter(
            SpreadsheetRow.id == row_id,
            SpreadsheetRow.spreadsheet_id == sheet_id,
        ).first()
        if not row:
            raise HTTPException(status_code=404, detail="Row not found")
        db.delete(row)
        db.commit()

    @classmethod
    def update_row(cls, db: Session, sheet_id: int, row_id: int, group_id: Optional[int] = None, position: Optional[int] = None) -> SpreadsheetRow:
        row = db.query(SpreadsheetRow).filter(
            SpreadsheetRow.id == row_id,
            SpreadsheetRow.spreadsheet_id == sheet_id,
        ).first()
        if not row:
            raise HTTPException(status_code=404, detail="Row not found")
        if group_id is not None:
            row.group_id = group_id if group_id != 0 else None
        if position is not None:
            row.position = position
        db.commit()
        db.refresh(row)
        return row

    @classmethod
    def duplicate_row(cls, db: Session, sheet_id: int, row_id: int, user_id: Optional[int] = None) -> SpreadsheetRow:
        original = db.query(SpreadsheetRow).filter(
            SpreadsheetRow.id == row_id,
            SpreadsheetRow.spreadsheet_id == sheet_id,
        ).first()
        if not original:
            raise HTTPException(status_code=404, detail="Row not found")
        max_pos = (
            db.query(SpreadsheetRow.position)
            .filter(SpreadsheetRow.spreadsheet_id == sheet_id)
            .order_by(SpreadsheetRow.position.desc())
            .first()
        )
        new_row = SpreadsheetRow(
            spreadsheet_id=sheet_id,
            group_id=original.group_id,
            parent_row_id=original.parent_row_id,
            position=(max_pos[0] + 1) if max_pos else 0,
            created_by_id=user_id,
        )
        db.add(new_row)
        db.flush()
        original_cells = db.query(SpreadsheetCell).filter(SpreadsheetCell.row_id == row_id).all()
        for cell in original_cells:
            new_cell = SpreadsheetCell(
                row_id=new_row.id,
                column_id=cell.column_id,
                value_text=cell.value_text,
                value_number=cell.value_number,
                value_date=cell.value_date,
            )
            db.add(new_cell)
        db.commit()
        db.refresh(new_row)
        return new_row

    @classmethod
    def reorder_rows(cls, db: Session, sheet_id: int, ordered_ids: List[int]) -> None:
        cls.get_or_404(db, sheet_id, "Spreadsheet")
        for idx, row_id in enumerate(ordered_ids):
            db.query(SpreadsheetRow).filter(
                SpreadsheetRow.id == row_id,
                SpreadsheetRow.spreadsheet_id == sheet_id,
            ).update({"position": idx})
        db.commit()

    # ── Cell upserts ──────────────────────────────────────────

    @classmethod
    def update_cell(
        cls, db: Session, sheet_id: int,
        row_id: int, column_id: int,
        value_text: Optional[str] = None,
        value_number: Optional[float] = None,
        value_date=None,
        user_id: Optional[int] = None,
    ) -> SpreadsheetCell:
        from app.utils.formula_engine import is_formula, evaluate_formula

        # Verify row belongs to the sheet
        row = db.query(SpreadsheetRow).filter(
            SpreadsheetRow.id == row_id,
            SpreadsheetRow.spreadsheet_id == sheet_id,
        ).first()
        if not row:
            raise HTTPException(status_code=404, detail="Row not found in this spreadsheet")

        # If value_text is a formula, evaluate it
        computed_value = None
        if value_text and is_formula(value_text):
            # Get all cell values for this row to resolve references
            row_cells = db.query(SpreadsheetCell).filter(
                SpreadsheetCell.row_id == row_id,
            ).all()
            row_values: dict[int, Any] = {}
            for rc in row_cells:
                if rc.column_id == column_id:
                    continue  # Skip the cell being updated
                if rc.value_number is not None:
                    row_values[rc.column_id] = rc.value_number
                elif rc.value_text is not None:
                    row_values[rc.column_id] = rc.value_text
            computed_value = evaluate_formula(value_text, row_values)

        cell = db.query(SpreadsheetCell).filter(
            SpreadsheetCell.row_id == row_id,
            SpreadsheetCell.column_id == column_id,
        ).first()

        if cell:
            cell.value_text = value_text
            cell.value_number = value_number
            cell.value_date = value_date
            cell.computed_value = computed_value
            cell.updated_by_id = user_id
        else:
            cell = SpreadsheetCell(
                row_id=row_id,
                column_id=column_id,
                value_text=value_text,
                value_number=value_number,
                value_date=value_date,
                computed_value=computed_value,
                updated_by_id=user_id,
            )
            db.add(cell)
        db.commit()
        db.refresh(cell)
        return cell

    @classmethod
    def bulk_update_cells(cls, db: Session, sheet_id: int, updates: list, user_id: Optional[int] = None) -> List[SpreadsheetCell]:
        results = []
        for u in updates:
            cell = cls.update_cell(
                db, sheet_id,
                row_id=u.row_id,
                column_id=u.column_id,
                value_text=u.value_text,
                value_number=u.value_number,
                value_date=u.value_date,
                user_id=user_id,
            )
            results.append(cell)
        return results

    # ── Comment CRUD ──────────────────────────────────────────

    @classmethod
    def list_comments(cls, db: Session, cell_id: int) -> List[CellComment]:
        return (
            db.query(CellComment)
            .filter(CellComment.cell_id == cell_id)
            .order_by(CellComment.created_at)
            .all()
        )

    @classmethod
    def create_comment(cls, db: Session, cell_id: int, user_id: int, schema: CommentCreate) -> CellComment:
        # Verify cell exists
        cell = db.query(SpreadsheetCell).filter(SpreadsheetCell.id == cell_id).first()
        if not cell:
            raise HTTPException(status_code=404, detail="Cell not found")
        comment = CellComment(
            cell_id=cell_id,
            user_id=user_id,
            content=schema.content,
        )
        db.add(comment)
        db.commit()
        db.refresh(comment)
        return comment

    @classmethod
    def update_comment(cls, db: Session, comment_id: int, user_id: int, schema: CommentUpdate) -> CellComment:
        comment = db.query(CellComment).filter(CellComment.id == comment_id).first()
        if not comment:
            raise HTTPException(status_code=404, detail="Comment not found")
        if comment.user_id != user_id:
            raise HTTPException(status_code=403, detail="You can only edit your own comments")
        comment.content = schema.content
        db.commit()
        db.refresh(comment)
        return comment

    @classmethod
    def delete_comment(cls, db: Session, comment_id: int, user_id: int, is_admin: bool = False) -> None:
        comment = db.query(CellComment).filter(CellComment.id == comment_id).first()
        if not comment:
            raise HTTPException(status_code=404, detail="Comment not found")
        if comment.user_id != user_id and not is_admin:
            raise HTTPException(status_code=403, detail="You can only delete your own comments")
        db.delete(comment)
        db.commit()
