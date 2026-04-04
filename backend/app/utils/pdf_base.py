"""
Shared PDF report utilities for ReportLab-based generators.

Provides common styles, document setup, table formatting, and title/footer
patterns shared across all report PDF generators. Eliminates ~200 lines of
duplicated boilerplate per generator.
"""

from __future__ import annotations

from datetime import datetime
from io import BytesIO
from typing import Any, Sequence

# ── Lazy ReportLab imports ────────────────────────────────────

from reportlab.lib.pagesizes import letter, landscape
from reportlab.lib.units import inch
from reportlab.lib.colors import HexColor, black, whitesmoke, grey
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether,
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT


# ── Color palette ─────────────────────────────────────────────

NAVY = HexColor('#1a237e')
DARK_GREY = HexColor('#424242')
TEXT_DARK = HexColor('#212121')
TABLE_HEADER_BG = HexColor('#1976d2')
ROW_WHITE = HexColor('#ffffff')
ROW_ALT = HexColor('#f5f5f5')

DORM_COLORS: dict[str, str] = {
    'Alpha': '#2e7d32',   # Green
    'Bravo': '#1976d2',   # Blue
    'Charlie': '#d32f2f', # Red
    'Delta': '#f57c00',   # Orange
}


# ── Style factories ───────────────────────────────────────────

def get_base_styles() -> dict[str, Any]:
    """
    Return the full set of shared ParagraphStyles used by most report PDFs.

    Returns dict with keys:
        sample, title, subtitle, header, cell, normal
    """
    sample = getSampleStyleSheet()

    title = ParagraphStyle(
        'CustomTitle',
        parent=sample['Heading1'],
        fontSize=24,
        textColor=NAVY,
        spaceAfter=20,
        alignment=TA_CENTER,
        fontName='Helvetica-Bold',
    )

    subtitle = ParagraphStyle(
        'Subtitle',
        parent=sample['Normal'],
        fontSize=12,
        textColor=DARK_GREY,
        spaceAfter=30,
        alignment=TA_CENTER,
        fontName='Helvetica',
    )

    header = ParagraphStyle(
        'TableHeader',
        parent=sample['Normal'],
        fontSize=10,
        textColor=whitesmoke,
        alignment=TA_CENTER,
        fontName='Helvetica-Bold',
        leading=12,
    )

    cell = ParagraphStyle(
        'TableCell',
        parent=sample['Normal'],
        fontSize=9,
        leading=11,
        wordWrap='CJK',
    )

    return {
        'sample': sample,
        'title': title,
        'subtitle': subtitle,
        'header': header,
        'cell': cell,
        'normal': sample['Normal'],
    }


def get_dorm_heading_styles(sample: Any = None) -> dict[str, ParagraphStyle]:
    """Color-coded heading styles for Alpha/Bravo/Charlie/Delta dorms."""
    if sample is None:
        sample = getSampleStyleSheet()

    return {
        name: ParagraphStyle(
            f'{name}Heading',
            parent=sample['Heading2'],
            fontSize=18,
            textColor=HexColor(color),
            spaceAfter=12,
            spaceBefore=12,
            fontName='Helvetica-Bold',
        )
        for name, color in DORM_COLORS.items()
    }


# ── Document setup ────────────────────────────────────────────

def create_doc(
    *,
    pagesize=letter,
    margins: float = 0.75,
) -> tuple[BytesIO, SimpleDocTemplate, list]:
    """
    Create a PDF buffer, SimpleDocTemplate, and empty story list.

    Args:
        pagesize: ReportLab page size (letter, landscape(letter), etc.)
        margins: Margin in inches (uniform on all sides)

    Returns:
        (buffer, doc, story) tuple
    """
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=pagesize,
        rightMargin=margins * inch,
        leftMargin=margins * inch,
        topMargin=margins * inch,
        bottomMargin=margins * inch,
    )
    return buffer, doc, []


# ── Title block ───────────────────────────────────────────────

def add_title_block(
    story: list,
    title: str,
    styles: dict[str, Any],
    *,
    date_range: tuple[str, str] | None = None,
    subtitle_text: str | None = None,
    include_timestamp: bool = True,
) -> None:
    """
    Append the standard title + subtitle + timestamp block to the story.

    Args:
        story: Platypus story list to append to
        title: Report title text
        styles: Dict from get_base_styles()
        date_range: Optional (start_date, end_date) as display strings
        subtitle_text: Optional custom subtitle line
        include_timestamp: Whether to add "Generated: ..." line
    """
    story.append(Paragraph(title, styles['title']))

    if subtitle_text:
        story.append(Paragraph(subtitle_text, styles['subtitle']))

    if date_range:
        story.append(Paragraph(
            f"Report Period: {date_range[0]} to {date_range[1]}",
            styles['subtitle'],
        ))

    if include_timestamp:
        ts = datetime.now().strftime('%B %d, %Y at %I:%M %p')
        story.append(Paragraph(f"Generated: {ts}", styles['subtitle']))

    story.append(Spacer(1, 0.3 * inch))


# ── Table formatting ──────────────────────────────────────────

STANDARD_TABLE_STYLE = TableStyle([
    ('BACKGROUND', (0, 0), (-1, 0), TABLE_HEADER_BG),
    ('TEXTCOLOR', (0, 0), (-1, 0), whitesmoke),
    ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
    ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
    ('FONTSIZE', (0, 0), (-1, 0), 10),
    ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
    ('TOPPADDING', (0, 0), (-1, 0), 10),
    ('BACKGROUND', (0, 1), (-1, -1), ROW_WHITE),
    ('TEXTCOLOR', (0, 1), (-1, -1), TEXT_DARK),
    ('GRID', (0, 0), (-1, -1), 1, grey),
    ('ROWBACKGROUNDS', (0, 1), (-1, -1), [ROW_WHITE, ROW_ALT]),
])


def build_table(
    data: Sequence[Sequence],
    col_widths: Sequence[float] | None = None,
    *,
    style: TableStyle | None = None,
    extra_cmds: list | None = None,
) -> Table:
    """
    Build a Table with standard styling (blue header, alternating rows, grid).

    Args:
        data: 2D list of cell values (first row = header)
        col_widths: Optional column widths in points
        style: Override the default table style entirely
        extra_cmds: Additional TableStyle commands to append

    Returns:
        Configured Table flowable
    """
    tbl = Table(data, colWidths=col_widths, repeatRows=1)
    ts = style or TableStyle(STANDARD_TABLE_STYLE.getCommands())
    if extra_cmds:
        for cmd in extra_cmds:
            ts.add(*cmd) if isinstance(cmd, tuple) else None
    tbl.setStyle(ts)
    return tbl


# ── Finalize ──────────────────────────────────────────────────

def finalize(
    doc: SimpleDocTemplate,
    story: list,
    buffer: BytesIO,
    *,
    return_bytes: bool = False,
) -> BytesIO | bytes:
    """
    Build the PDF and return the buffer (or raw bytes).

    Args:
        doc: The SimpleDocTemplate
        story: Platypus story list
        buffer: BytesIO buffer
        return_bytes: If True, return buffer.getvalue() instead of BytesIO

    Returns:
        BytesIO positioned at 0, or raw bytes if return_bytes=True
    """
    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue() if return_bytes else buffer
