"""
Wacky Wednesday Report PDF Generator
Generates PDF reports listing youth eligible for Wacky Wednesday.
Eligible = zero non-dropped writeups in the date range.
Only eligible youth appear on the report, organized by dorm and pod.
"""

from datetime import datetime
from io import BytesIO
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_, desc


def generate_wacky_wednesday_report_pdf(
    db: Session,
    start_date: str,
    end_date: str
) -> BytesIO:
    """
    Generate a PDF report of youth eligible for Wacky Wednesday.

    Rules:
    - Only active youth (status = 0) are included
    - Youth on Red level are excluded
    - Only youth with active room assignments are included
    - Dropped writeups do not count as writeups
    - Only youth with 0 non-dropped writeups in the date range are listed
    - Report organized by Dorm, then by Pod within each dorm
    - Includes room number for each youth

    Args:
        db: Database session
        start_date: Start date in YYYY-MM-DD format
        end_date: End date in YYYY-MM-DD format

    Returns:
        BytesIO: PDF file as bytes
    """
    from reportlab.lib.units import inch
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.platypus import Paragraph, Spacer, Table, TableStyle, PageBreak
    from reportlab.lib.colors import HexColor, whitesmoke, grey

    from .pdf_base import (
        get_base_styles, get_dorm_heading_styles,
        create_doc, add_title_block, finalize,
    )

    # Import models
    from ..models.youth import Youth
    from ..models.phase_record import PhaseRecord
    from ..models.writeup import Writeup, DisciplinaryBoardOutcome
    from ..models.room_assignment import RoomAssignment
    from ..models.enums import DisciplinaryBoardOutcomeType

    # Parse dates
    start_dt = datetime.strptime(start_date, '%Y-%m-%d')
    end_dt = datetime.strptime(end_date, '%Y-%m-%d').replace(hour=23, minute=59, second=59)

    # Create PDF document
    buffer, doc, story = create_doc()
    styles = get_base_styles()
    dorm_heading_styles = get_dorm_heading_styles(styles['sample'])
    header_style = styles['header']

    # Title block
    add_title_block(
        story, "Wacky Wednesday Report", styles,
        date_range=(start_dt.strftime('%B %d, %Y'), end_dt.strftime('%B %d, %Y')),
    )

    # Get all active youth (status = 0) with their current room assignments
    all_youth = db.query(Youth).filter(Youth.status == 0).all()

    # Pre-fetch dropped outcome IDs so we can exclude them from writeup counts
    dropped_outcome_ids = [
        o.id for o in db.query(DisciplinaryBoardOutcome).filter(
            DisciplinaryBoardOutcome.outcome_type == DisciplinaryBoardOutcomeType.DROPPED
        ).all()
    ]

    # Organize eligible youth by dorm then pod
    youth_by_dorm_pod = {}  # {dorm: {pod: [youth_data]}}

    for youth in all_youth:
        # Get current room assignment
        current_assignment = db.query(RoomAssignment).filter(
            and_(
                RoomAssignment.youth_id == youth.id,
                RoomAssignment.is_active == True
            )
        ).first()

        # Skip if no current room assignment
        if not current_assignment:
            continue

        # Skip Charlie dorm except pod 1
        if current_assignment.dorm == 'Charlie' and current_assignment.pod != 1:
            continue

        # Get most recent phase record for this youth
        latest_phase_record = db.query(PhaseRecord).filter(
            PhaseRecord.youth_id == youth.id
        ).order_by(desc(PhaseRecord.week_start)).first()

        # Skip if no phase record or on Red level
        if not latest_phase_record or not latest_phase_record.phase:
            continue

        phase_str = str(latest_phase_record.phase).strip().upper()
        if 'RED' in phase_str:
            continue

        # Count non-dropped writeups in date range for this youth
        writeup_query = db.query(Writeup).filter(
            and_(
                Writeup.youth_id == youth.id,
                Writeup.incident_date >= start_dt,
                Writeup.incident_date <= end_dt
            )
        )
        if dropped_outcome_ids:
            writeup_query = writeup_query.filter(
                ~Writeup.board_outcome_id.in_(dropped_outcome_ids)
                | Writeup.board_outcome_id.is_(None)
            )
        writeup_count = writeup_query.count()

        # Only include youth with 0 non-dropped writeups
        if writeup_count > 0:
            continue

        # Group by dorm then pod
        dorm = current_assignment.dorm
        pod = current_assignment.pod or 'Unassigned'

        if dorm not in youth_by_dorm_pod:
            youth_by_dorm_pod[dorm] = {}
        if pod not in youth_by_dorm_pod[dorm]:
            youth_by_dorm_pod[dorm][pod] = []

        youth_by_dorm_pod[dorm][pod].append({
            'name': f"{youth.last_name}, {youth.first_name}",
            'room': current_assignment.room_number,
        })

    # Pod sub-heading style
    pod_heading_style = ParagraphStyle(
        'PodHeading',
        parent=styles['sample']['Heading3'],
        fontSize=14,
        textColor=HexColor('#37474f'),
        spaceAfter=8,
        spaceBefore=8,
        fontName='Helvetica-Bold'
    )

    # Sort dorms in order: Alpha, Bravo, Charlie, Delta
    dorm_order = {'Alpha': 1, 'Bravo': 2, 'Charlie': 3, 'Delta': 4}
    sorted_dorms = sorted(
        youth_by_dorm_pod.keys(),
        key=lambda x: dorm_order.get(x, 999)
    )

    # Generate report for each dorm
    first_section = True
    for dorm in sorted_dorms:
        pods = youth_by_dorm_pod[dorm]

        # Total eligible across all pods in this dorm
        dorm_total = sum(len(yl) for yl in pods.values())
        if dorm_total == 0:
            continue

        # Add page break between dorm sections
        if not first_section:
            story.append(PageBreak())
        first_section = False

        # Choose heading style based on dorm
        heading_style = dorm_heading_styles.get(dorm, dorm_heading_styles['Alpha'])

        heading = Paragraph(f"{dorm} Dorm ({dorm_total} Eligible Youth)", heading_style)
        story.append(heading)

        # Sort pods alphabetically within each dorm
        sorted_pods = sorted(pods.keys())

        for pod in sorted_pods:
            youth_list = pods[pod]
            if not youth_list:
                continue

            # Sort by name within each pod
            youth_list.sort(key=lambda x: x['name'])

            story.append(Spacer(1, 0.15*inch))
            pod_heading = Paragraph(f"Pod {pod} ({len(youth_list)} Youth)", pod_heading_style)
            story.append(pod_heading)
            story.append(Spacer(1, 0.1*inch))

            # Create table
            table_data = [
                [
                    Paragraph('Youth Name', header_style),
                    Paragraph('Room', header_style),
                ]
            ]

            for youth_data in youth_list:
                table_data.append([
                    youth_data['name'],
                    str(youth_data['room']),
                ])

            # Create table with styling
            col_widths = [4.5*inch, 2.0*inch]
            table = Table(table_data, colWidths=col_widths, repeatRows=1)

            table.setStyle(TableStyle([
                # Header styling
                ('BACKGROUND', (0, 0), (-1, 0), HexColor('#1976d2')),
                ('TEXTCOLOR', (0, 0), (-1, 0), whitesmoke),
                ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
                ('VALIGN', (0, 0), (-1, 0), 'MIDDLE'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 10),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
                ('TOPPADDING', (0, 0), (-1, 0), 10),

                # Data rows styling
                ('BACKGROUND', (0, 1), (-1, -1), HexColor('#ffffff')),
                ('TEXTCOLOR', (0, 1), (-1, -1), HexColor('#212121')),
                ('ALIGN', (0, 1), (0, -1), 'LEFT'),  # Name left-aligned
                ('ALIGN', (1, 1), (-1, -1), 'CENTER'),  # Room centered
                ('VALIGN', (0, 1), (-1, -1), 'MIDDLE'),
                ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
                ('FONTSIZE', (0, 1), (-1, -1), 10),
                ('TOPPADDING', (0, 1), (-1, -1), 8),
                ('BOTTOMPADDING', (0, 1), (-1, -1), 8),
                ('LEFTPADDING', (0, 0), (-1, -1), 10),
                ('RIGHTPADDING', (0, 0), (-1, -1), 10),

                # Grid
                ('GRID', (0, 0), (-1, -1), 1, grey),

                # Alternating row colors
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [HexColor('#ffffff'), HexColor('#f5f5f5')]),
            ]))

            story.append(table)

        story.append(Spacer(1, 0.3*inch))

        # Summary for this dorm
        summary_text = f"<b>Total Eligible in {dorm}:</b> {dorm_total} youth"
        summary = Paragraph(summary_text, styles['normal'])
        story.append(summary)

    # Build PDF
    return finalize(doc, story, buffer)
