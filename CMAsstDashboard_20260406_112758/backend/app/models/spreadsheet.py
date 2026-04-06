"""
Spreadsheet models — collaborative spreadsheets with typed columns,
row grouping, cell-level storage, and comments.
"""
from sqlalchemy import (
    Column, Integer, String, Text, Float, DateTime, Boolean,
    ForeignKey, UniqueConstraint, func,
)
from sqlalchemy.orm import relationship
from app.database import Base


class Spreadsheet(Base):
    """A user-created spreadsheet (like a Monday board)."""
    __tablename__ = "spreadsheets"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)

    created_by_id = Column(Integer, ForeignKey("users.id"), index=True)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    # Relationships
    created_by = relationship("User", foreign_keys=[created_by_id])
    columns = relationship(
        "SpreadsheetColumn",
        back_populates="spreadsheet",
        cascade="all, delete-orphan",
        order_by="SpreadsheetColumn.position",
    )
    groups = relationship(
        "SpreadsheetGroup",
        back_populates="spreadsheet",
        cascade="all, delete-orphan",
        order_by="SpreadsheetGroup.position",
    )
    rows = relationship(
        "SpreadsheetRow",
        back_populates="spreadsheet",
        cascade="all, delete-orphan",
        order_by="SpreadsheetRow.position",
    )


class SpreadsheetColumn(Base):
    """Column definition with type and configuration."""
    __tablename__ = "spreadsheet_columns"
    __table_args__ = (
        UniqueConstraint("spreadsheet_id", "position", name="uq_col_position"),
    )

    id = Column(Integer, primary_key=True, index=True)
    spreadsheet_id = Column(
        Integer, ForeignKey("spreadsheets.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    name = Column(String(255), nullable=False)
    # text | number | date | dropdown | person | status | formula
    column_type = Column(String(50), nullable=False, default="text")
    position = Column(Integer, nullable=False, default=0)
    width = Column(Integer, nullable=False, default=150)
    # JSON blob: dropdown options, status colors, formula expression,
    # conditional formatting rules, etc.
    config = Column(Text, nullable=True)

    spreadsheet = relationship("Spreadsheet", back_populates="columns")
    cells = relationship(
        "SpreadsheetCell",
        back_populates="column",
        cascade="all, delete-orphan",
    )


class SpreadsheetGroup(Base):
    """Row group (like Monday's groups) — optional categorization of rows."""
    __tablename__ = "spreadsheet_groups"

    id = Column(Integer, primary_key=True, index=True)
    spreadsheet_id = Column(
        Integer, ForeignKey("spreadsheets.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    name = Column(String(255), nullable=False, default="New Group")
    position = Column(Integer, nullable=False, default=0)
    color = Column(String(7), nullable=False, default="#579BFC")  # hex colour
    is_collapsed = Column(Boolean, nullable=False, default=False)

    spreadsheet = relationship("Spreadsheet", back_populates="groups")
    rows = relationship(
        "SpreadsheetRow",
        back_populates="group",
        order_by="SpreadsheetRow.position",
    )


class SpreadsheetRow(Base):
    """A single row in the spreadsheet, optionally grouped and nested."""
    __tablename__ = "spreadsheet_rows"

    id = Column(Integer, primary_key=True, index=True)
    spreadsheet_id = Column(
        Integer, ForeignKey("spreadsheets.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    group_id = Column(
        Integer, ForeignKey("spreadsheet_groups.id", ondelete="SET NULL"),
        nullable=True, index=True,
    )
    parent_row_id = Column(
        Integer, ForeignKey("spreadsheet_rows.id", ondelete="CASCADE"),
        nullable=True, index=True,
    )
    position = Column(Integer, nullable=False, default=0)

    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=func.now())

    spreadsheet = relationship("Spreadsheet", back_populates="rows")
    group = relationship("SpreadsheetGroup", back_populates="rows")
    parent_row = relationship("SpreadsheetRow", remote_side="SpreadsheetRow.id")
    cells = relationship(
        "SpreadsheetCell",
        back_populates="row",
        cascade="all, delete-orphan",
    )
    created_by = relationship("User", foreign_keys=[created_by_id])


class SpreadsheetCell(Base):
    """Individual cell value — one per (row, column) pair."""
    __tablename__ = "spreadsheet_cells"
    __table_args__ = (
        UniqueConstraint("row_id", "column_id", name="uq_cell_row_col"),
    )

    id = Column(Integer, primary_key=True, index=True)
    row_id = Column(
        Integer, ForeignKey("spreadsheet_rows.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    column_id = Column(
        Integer, ForeignKey("spreadsheet_columns.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    value_text = Column(Text, nullable=True)
    value_number = Column(Float, nullable=True)
    value_date = Column(DateTime, nullable=True)
    computed_value = Column(Text, nullable=True)  # formula result cache

    updated_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    row = relationship("SpreadsheetRow", back_populates="cells")
    column = relationship("SpreadsheetColumn", back_populates="cells")
    updated_by = relationship("User", foreign_keys=[updated_by_id])
    comments = relationship(
        "CellComment",
        back_populates="cell",
        cascade="all, delete-orphan",
        order_by="CellComment.created_at",
    )


class CellComment(Base):
    """Threaded comment on a specific cell."""
    __tablename__ = "cell_comments"

    id = Column(Integer, primary_key=True, index=True)
    cell_id = Column(
        Integer, ForeignKey("spreadsheet_cells.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    cell = relationship("SpreadsheetCell", back_populates="comments")
    user = relationship("User", foreign_keys=[user_id])
