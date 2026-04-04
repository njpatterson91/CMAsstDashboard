"""
Phase 5 Report PDF Generator
Generates a PDF listing all active youth currently on Phase 5,
separated by security level (Hardware Secure / Staff Secure).
"""

from datetime import datetime
from io import BytesIO
from sqlalchemy.orm import Session
from sqlalchemy import and_, desc


def generate_phase5_report_pdf(db: Session) -> BytesIO:
    """
    Generate a PDF report of all active youth currently on Phase 5,
    as a single list separated into Hardware Secure and Staff Secure sections.

    Criteria:
    - Active youth only (status = 0)
    - Must have an active room assignment
    - Latest PhaseRecord must indicate Phase 5

    Returns:
        BytesIO: PDF file buffer
    """
    from reportlab.lib.units import inch
    from reportlab.lib.colors import HexColor, whitesmoke, grey
    from reportlab.platypus import Paragraph, Spacer, Table, TableStyle
    from reportlab.lib.styles import ParagraphStyle
    import re

    from .pdf_base import get_base_styles, create_doc, add_title_block, finalize
    from ..models.youth import Youth
    from ..models.phase_record import PhaseRecord
    from ..models.room_assignment import RoomAssignment

    # ── PDF setup ────────────────────────────────────────────────
    buffer, doc, story = create_doc()
    styles = get_base_styles()

    section_heading_styles = {
        "Hardware Secure": ParagraphStyle(
            "HardwareHeading", parent=styles['sample']["Heading2"],
            fontSize=18, textColor=HexColor("#d32f2f"),
            spaceAfter=12, spaceBefore=20, fontName="Helvetica-Bold",
        ),
        "Staff Secure": ParagraphStyle(
            "StaffHeading", parent=styles['sample']["Heading2"],
            fontSize=18, textColor=HexColor("#1976d2"),
            spaceAfter=12, spaceBefore=20, fontName="Helvetica-Bold",
        ),
    }

    header_style = styles['header']

    # ── Title ────────────────────────────────────────────────────
    add_title_block(story, "Phase 5 Youth Report", styles, include_timestamp=True)

    # ── Query data ───────────────────────────────────────────────
    all_youth = db.query(Youth).filter(Youth.status == 0).all()

    # Group by security level
    youth_by_security: dict[str, list[dict]] = {
        "Hardware Secure": [],
        "Staff Secure": [],
    }

    for youth in all_youth:
        # Must have an active room assignment
        assignment = db.query(RoomAssignment).filter(
            and_(
                RoomAssignment.youth_id == youth.id,
                RoomAssignment.is_active == True,
            )
        ).first()
        if not assignment:
            continue

        # Get most-recent phase record
        latest = db.query(PhaseRecord).filter(
            PhaseRecord.youth_id == youth.id,
        ).order_by(desc(PhaseRecord.week_start)).first()

        if not latest or not latest.phase:
            continue

        # Determine phase number
        phase_str = str(latest.phase).strip().upper()
        nums = re.findall(r"\d+", phase_str)
        if not nums:
            continue
        phase_number = int(nums[0])

        if phase_number != 5:
            continue

        security = youth.security_level or "Staff Secure"
        if security not in youth_by_security:
            security = "Staff Secure"

        youth_by_security[security].append({
            "name": f"{youth.last_name}, {youth.first_name}",
            "phase": phase_str.title(),
            "week": latest.week_start.strftime("%m/%d/%Y") if latest.week_start else "N/A",
            "room": assignment.room_number,
            "location": f"{assignment.dorm} - Pod {assignment.pod}",
        })

    # ── Check if any data ────────────────────────────────────────
    total = sum(len(v) for v in youth_by_security.values())
    if total == 0:
        story.append(Paragraph(
            "No active youth are currently on Phase 5 with an assigned dorm.",
            styles['normal'],
        ))
        return finalize(doc, story, buffer)

    # ── Build a section per security level ───────────────────────
    def _build_table(youth_list: list[dict]) -> Table:
        table_data = [[
            Paragraph("Youth Name", header_style),
            Paragraph("Phase", header_style),
            Paragraph("Week Of", header_style),
            Paragraph("Room", header_style),
            Paragraph("Location", header_style),
        ]]
        for yd in youth_list:
            table_data.append([
                yd["name"],
                yd["phase"],
                yd["week"],
                str(yd["room"]),
                yd["location"],
            ])

        col_widths = [2.4 * inch, 0.9 * inch, 1.2 * inch, 0.7 * inch, 1.5 * inch]
        table = Table(table_data, colWidths=col_widths, repeatRows=1)
        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), HexColor("#1976d2")),
            ("TEXTCOLOR", (0, 0), (-1, 0), whitesmoke),
            ("ALIGN", (0, 0), (-1, 0), "CENTER"),
            ("VALIGN", (0, 0), (-1, 0), "MIDDLE"),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 10),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 10),
            ("TOPPADDING", (0, 0), (-1, 0), 10),
            ("BACKGROUND", (0, 1), (-1, -1), HexColor("#ffffff")),
            ("TEXTCOLOR", (0, 1), (-1, -1), HexColor("#212121")),
            ("ALIGN", (0, 1), (0, -1), "LEFT"),
            ("ALIGN", (1, 1), (-1, -1), "CENTER"),
            ("VALIGN", (0, 1), (-1, -1), "MIDDLE"),
            ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
            ("FONTSIZE", (0, 1), (-1, -1), 10),
            ("TOPPADDING", (0, 1), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 1), (-1, -1), 8),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
            ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ("GRID", (0, 0), (-1, -1), 1, grey),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1),
             [HexColor("#ffffff"), HexColor("#f5f5f5")]),
        ]))
        return table

    for section in ["Hardware Secure", "Staff Secure"]:
        youth_list = youth_by_security[section]
        youth_list.sort(key=lambda y: y["name"])

        heading = section_heading_styles[section]
        story.append(Paragraph(
            f"{section} ({len(youth_list)} Youth)",
            heading,
        ))

        if not youth_list:
            story.append(Paragraph("No Phase 5 youth in this section.", styles['normal']))
        else:
            story.append(Spacer(1, 0.15 * inch))
            story.append(_build_table(youth_list))

        story.append(Spacer(1, 0.3 * inch))

    # ── Grand total ──────────────────────────────────────────────
    story.append(Spacer(1, 0.1 * inch))
    story.append(Paragraph(
        f"<b>Total Phase 5 Youth: {total}</b>",
        styles['normal'],
    ))

    return finalize(doc, story, buffer)
