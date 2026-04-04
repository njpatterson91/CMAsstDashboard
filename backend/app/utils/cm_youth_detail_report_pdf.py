"""
Case Manager Youth Detail Report PDF Generator

Generates a comprehensive PDF for each case manager showing their assigned
youth with full writeup details, visitation history, and recent phase records.
"""
from io import BytesIO
from datetime import datetime
from sqlalchemy.orm import Session
from sqlalchemy import desc

from .pdf_base import (
    get_base_styles, create_doc, add_title_block, build_table, finalize,
    NAVY, DARK_GREY, TABLE_HEADER_BG,
)

from reportlab.lib.units import inch
from reportlab.lib.colors import HexColor
from reportlab.platypus import Paragraph, Spacer, PageBreak, KeepTogether
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT


def generate_cm_youth_detail_report_pdf(
    db: Session,
    start_date: str,
    end_date: str,
) -> BytesIO:
    """
    Generate a comprehensive case manager youth detail PDF report.

    For each case manager, shows every assigned youth with:
    - Full writeup details in the date range
    - Visitations in the date range
    - Last 4 phase records with point totals

    Args:
        db: Database session
        start_date: Start date in YYYY-MM-DD format
        end_date: End date in YYYY-MM-DD format

    Returns:
        BytesIO: PDF file buffer
    """
    from ..models.youth import Youth
    from ..models.staff import Staff
    from ..models.writeup import Writeup, OffenseCategory, DisciplinaryBoardOutcome
    from ..models.visitation import Visitation, ApprovedVisitor
    from ..models.phase_record import PhaseRecord

    # Parse dates
    start_dt = datetime.strptime(start_date, "%Y-%m-%d")
    end_dt = datetime.strptime(end_date, "%Y-%m-%d").replace(hour=23, minute=59, second=59)

    # ── Gather all active youth grouped by case manager ───────
    active_youth = (
        db.query(Youth)
        .filter(Youth.status == 0)
        .order_by(Youth.last_name, Youth.first_name)
        .all()
    )

    # Group youth by case manager
    cm_map: dict[int | None, dict] = {}

    for youth in active_youth:
        cm_id = youth.case_manager_id

        if cm_id not in cm_map:
            if cm_id is not None:
                cm = db.query(Staff).filter(Staff.id == cm_id).first()
                cm_map[cm_id] = {
                    "first_name": cm.first_name if cm else "Unknown",
                    "last_name": cm.last_name if cm else "",
                    "youth": [],
                }
            else:
                cm_map[cm_id] = {
                    "first_name": "Unassigned",
                    "last_name": "",
                    "youth": [],
                }

        # ── Writeups in date range ────────────────────────────
        writeups = (
            db.query(Writeup)
            .filter(
                Writeup.youth_id == youth.id,
                Writeup.incident_date >= start_dt,
                Writeup.incident_date <= end_dt,
            )
            .order_by(Writeup.incident_date.desc())
            .all()
        )

        writeup_items = []
        for w in writeups:
            oc = (
                db.query(OffenseCategory)
                .filter(OffenseCategory.id == w.offense_category_id)
                .first()
                if w.offense_category_id
                else None
            )
            bo = (
                db.query(DisciplinaryBoardOutcome)
                .filter(DisciplinaryBoardOutcome.id == w.board_outcome_id)
                .first()
                if w.board_outcome_id
                else None
            )
            writeup_items.append({
                "incident_date": w.incident_date,
                "incident_time": w.incident_time or "",
                "incident_location": w.incident_location or "N/A",
                "offense": oc.category_name if oc else "N/A",
                "offense_type": oc.category_type if oc else "",
                "description": w.incident_description or "",
                "youth_statement": w.youth_statement or "",
                "staff_notes": w.staff_notes or "",
                "status": w.status or "",
                "board_outcome": bo.outcome_type if bo else "",
            })

        # ── Visitations in date range ─────────────────────────
        visitations = (
            db.query(Visitation)
            .filter(
                Visitation.youth_id == youth.id,
                Visitation.visit_date >= start_dt,
                Visitation.visit_date <= end_dt,
            )
            .order_by(Visitation.visit_date.desc())
            .all()
        )

        visit_items = []
        for v in visitations:
            visitor = (
                db.query(ApprovedVisitor)
                .filter(ApprovedVisitor.id == v.approved_visitor_id)
                .first()
                if v.approved_visitor_id
                else None
            )
            visit_items.append({
                "visit_date": v.visit_date,
                "visitor_name": (
                    f"{visitor.first_name} {visitor.last_name}"
                    if visitor
                    else (v.visitor_name or "Unknown")
                ),
                "relation": visitor.relation_to_youth if visitor else "N/A",
            })

        # ── Last 4 phase records ──────────────────────────────
        phase_records = (
            db.query(PhaseRecord)
            .filter(PhaseRecord.youth_id == youth.id)
            .order_by(PhaseRecord.week_end.desc())
            .limit(4)
            .all()
        )

        phase_items = []
        for pr in phase_records:
            phase_items.append({
                "phase": pr.phase or "",
                "week_start": pr.week_start,
                "week_end": pr.week_end,
                "points_received": pr.points_received,
                "points_possible": pr.points_possible,
                "points_lost": pr.points_lost,
                "percent": pr.percent,
            })

        cm_map[cm_id]["youth"].append({
            "first_name": youth.first_name,
            "last_name": youth.last_name,
            "writeups": writeup_items,
            "visitations": visit_items,
            "phase_records": phase_items,
        })

    # ── Sort case managers (alpha, unassigned last) ───────────
    sorted_cms = sorted(
        cm_map.items(),
        key=lambda x: (
            x[0] is None,          # Unassigned goes last
            x[1]["last_name"],
            x[1]["first_name"],
        ),
    )

    # ── Build PDF ─────────────────────────────────────────────
    buffer, doc, story = create_doc()
    styles = get_base_styles()

    cm_heading = ParagraphStyle(
        "CMHeading",
        parent=styles["sample"]["Heading2"],
        fontSize=18,
        textColor=HexColor("#1976d2"),
        spaceAfter=10,
        spaceBefore=6,
        fontName="Helvetica-Bold",
    )

    youth_heading = ParagraphStyle(
        "YouthHeading",
        parent=styles["sample"]["Heading3"],
        fontSize=14,
        textColor=DARK_GREY,
        spaceAfter=6,
        spaceBefore=12,
        fontName="Helvetica-Bold",
    )

    section_heading = ParagraphStyle(
        "SectionHeading",
        parent=styles["sample"]["Heading4"],
        fontSize=11,
        textColor=NAVY,
        spaceAfter=4,
        spaceBefore=8,
        fontName="Helvetica-Bold",
    )

    no_data_style = ParagraphStyle(
        "NoData",
        parent=styles["normal"],
        fontSize=9,
        textColor=DARK_GREY,
        leftIndent=12,
        spaceAfter=6,
    )

    cell_style = styles["cell"]

    # Display date range strings
    start_display = start_dt.strftime("%B %d, %Y")
    end_display = end_dt.strftime("%B %d, %Y")

    # Title block
    add_title_block(
        story,
        "Case Manager Youth Detail Report",
        styles,
        date_range=(start_display, end_display),
    )

    # Summary line
    total_youth = sum(len(cm["youth"]) for _, cm in sorted_cms)
    story.append(
        Paragraph(
            f"<b>Case Managers:</b> {len(sorted_cms)} &nbsp;&nbsp;|&nbsp;&nbsp; "
            f"<b>Active Youth:</b> {total_youth}",
            styles["subtitle"],
        )
    )
    story.append(Spacer(1, 0.3 * inch))

    # ── Case manager sections ─────────────────────────────────
    for idx, (cm_id, cm_data) in enumerate(sorted_cms):
        if idx > 0:
            story.append(PageBreak())

        cm_name = f"{cm_data['first_name']} {cm_data['last_name']}".strip()
        story.append(Paragraph(f"Case Manager: {cm_name}", cm_heading))

        youth_count = len(cm_data["youth"])
        story.append(
            Paragraph(f"<i>{youth_count} assigned youth</i>", styles["normal"])
        )
        story.append(Spacer(1, 0.15 * inch))

        for y_data in cm_data["youth"]:
            y_name = f"{y_data['first_name']} {y_data['last_name']}"
            story.append(Paragraph(y_name, youth_heading))

            # ── Writeups section ──────────────────────────────
            story.append(Paragraph("Writeups", section_heading))

            if y_data["writeups"]:
                for wi, w in enumerate(y_data["writeups"]):
                    date_str = w["incident_date"].strftime("%m/%d/%Y") if w["incident_date"] else "N/A"
                    time_str = w["incident_time"] or ""
                    dt_display = f"{date_str} {time_str}".strip()

                    offense_str = w["offense"]
                    if w["offense_type"]:
                        offense_str += f" ({w['offense_type']})"

                    status_str = w["status"]
                    if w["board_outcome"]:
                        status_str += f" — {w['board_outcome']}"

                    # Writeup header row
                    header_data = [
                        ["Date/Time", "Location", "Offense", "Status"],
                        [
                            Paragraph(dt_display, cell_style),
                            Paragraph(w["incident_location"], cell_style),
                            Paragraph(offense_str, cell_style),
                            Paragraph(status_str, cell_style),
                        ],
                    ]
                    header_table = build_table(
                        header_data,
                        col_widths=[1.3 * inch, 1.2 * inch, 2.5 * inch, 2.0 * inch],
                    )

                    # Detail rows for description, youth statement, staff notes
                    detail_parts = []
                    if w["description"]:
                        detail_parts.append(
                            Paragraph(
                                f"<b>Description:</b> {w['description']}",
                                cell_style,
                            )
                        )
                    if w["youth_statement"]:
                        detail_parts.append(
                            Paragraph(
                                f"<b>Youth Statement:</b> {w['youth_statement']}",
                                cell_style,
                            )
                        )
                    if w["staff_notes"]:
                        detail_parts.append(
                            Paragraph(
                                f"<b>Staff Notes:</b> {w['staff_notes']}",
                                cell_style,
                            )
                        )

                    group = [header_table]
                    if detail_parts:
                        for dp in detail_parts:
                            group.append(Spacer(1, 2))
                            group.append(dp)
                    group.append(Spacer(1, 0.12 * inch))

                    story.append(KeepTogether(group))
            else:
                story.append(
                    Paragraph("No writeups in this period.", no_data_style)
                )

            # ── Visitations section ───────────────────────────
            story.append(Paragraph("Visitations", section_heading))

            if y_data["visitations"]:
                visit_data = [["Date", "Visitor", "Relation"]]
                for v in y_data["visitations"]:
                    v_date = (
                        v["visit_date"].strftime("%m/%d/%Y")
                        if v["visit_date"]
                        else "N/A"
                    )
                    visit_data.append([
                        Paragraph(v_date, cell_style),
                        Paragraph(v["visitor_name"], cell_style),
                        Paragraph(v["relation"], cell_style),
                    ])

                visit_table = build_table(
                    visit_data,
                    col_widths=[1.5 * inch, 3.0 * inch, 2.5 * inch],
                )
                story.append(visit_table)
            else:
                story.append(
                    Paragraph("No visitations in this period.", no_data_style)
                )

            # ── Phase records section ─────────────────────────
            story.append(Paragraph("Recent Phase Records (Last 4 Weeks)", section_heading))

            if y_data["phase_records"]:
                phase_data = [
                    ["Week", "Phase", "Received", "Possible", "Lost", "%"]
                ]
                for pr in y_data["phase_records"]:
                    ws = pr["week_start"].strftime("%m/%d") if pr["week_start"] else "?"
                    we = pr["week_end"].strftime("%m/%d") if pr["week_end"] else "?"
                    week_str = f"{ws} - {we}"

                    pct = f"{pr['percent']:.0f}%" if pr["percent"] is not None else "N/A"

                    phase_data.append([
                        Paragraph(week_str, cell_style),
                        Paragraph(str(pr["phase"]), cell_style),
                        Paragraph(str(pr["points_received"] or 0), cell_style),
                        Paragraph(str(pr["points_possible"] or 0), cell_style),
                        Paragraph(str(pr["points_lost"] or 0), cell_style),
                        Paragraph(pct, cell_style),
                    ])

                phase_table = build_table(
                    phase_data,
                    col_widths=[1.3 * inch, 1.0 * inch, 1.1 * inch, 1.1 * inch, 1.0 * inch, 0.8 * inch],
                )
                story.append(phase_table)
            else:
                story.append(
                    Paragraph("No phase records found.", no_data_style)
                )

            # Spacer between youth
            story.append(Spacer(1, 0.35 * inch))

    # ── Finalize ──────────────────────────────────────────────
    return finalize(doc, story, buffer)
