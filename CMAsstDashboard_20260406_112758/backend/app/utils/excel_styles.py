"""
Shared openpyxl Excel formatting utilities.

Provides common styles, border definitions, and helper functions used by
the phase timeline and roster Excel exports. Eliminates duplicated style
definitions and repetitive cell-formatting loops.
"""

from __future__ import annotations

from typing import Any, Sequence

from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.worksheet import Worksheet


# ── Common style constants ───────────────────────────────────

THIN_SIDE = Side(style="thin")

THIN_BORDER = Border(
    left=THIN_SIDE,
    right=THIN_SIDE,
    top=THIN_SIDE,
    bottom=THIN_SIDE,
)

DATA_FONT = Font(size=11)
BOLD_FONT = Font(bold=True, size=11)
TITLE_FONT = Font(bold=True, size=14)

CENTER = Alignment(horizontal="center")
CENTER_VERT = Alignment(horizontal="center", vertical="center")
WRAP_CENTER = Alignment(horizontal="center", vertical="center", wrap_text=True)

# Pre-built header fills
BLUE_FILL = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
WHITE_BOLD_FONT = Font(bold=True, size=12, color="FFFFFF")


# ── Helper functions ─────────────────────────────────────────

def set_column_widths(ws: Worksheet, widths: dict[str, float]) -> None:
    """
    Set column widths from a {letter: width} dict.

        set_column_widths(ws, {"A": 8, "B": 35, "C": 12})
    """
    for col_letter, width in widths.items():
        ws.column_dimensions[col_letter].width = width


def style_header_row(
    ws: Worksheet,
    row: int,
    headers: Sequence[str],
    *,
    font: Font = BOLD_FONT,
    fill: PatternFill | None = None,
    alignment: Alignment = CENTER,
    border: Border = THIN_BORDER,
    start_col: int = 1,
) -> None:
    """
    Write header values into *row* starting at *start_col* and apply styles.
    """
    for i, header in enumerate(headers, start=start_col):
        cell = ws.cell(row=row, column=i, value=header)
        cell.font = font
        cell.alignment = alignment
        cell.border = border
        if fill:
            cell.fill = fill


def style_cell(
    cell: Any,
    *,
    font: Font | None = None,
    border: Border | None = THIN_BORDER,
    fill: PatternFill | None = None,
    alignment: Alignment | None = None,
    number_format: str | None = None,
) -> None:
    """Apply styles to a single openpyxl Cell in one call."""
    if font:
        cell.font = font
    if border:
        cell.border = border
    if fill:
        cell.fill = fill
    if alignment:
        cell.alignment = alignment
    if number_format:
        cell.number_format = number_format
