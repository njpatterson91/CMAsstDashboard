"""
Commissary Report PDF Generator
Generates PDF reports for youth commissary eligibility based on phase and writeups.
Commissary items = Phase number - Writeup count (minimum 0).
"""

from datetime import datetime
from io import BytesIO
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_, desc


def generate_commissary_report_pdf(
    db: Session,
    start_date: str,
    end_date: str
) -> BytesIO:
    """
    Generate a PDF report of commissary eligibility for all youth.
    
    Rules:
    - Only active youth (status = 0) are included
    - Youth on Red level are excluded from the list
    - Only youth with active room assignments are included
    - Dropped writeups are excluded from the writeup count
    - Commissary items = Phase number - Writeup count (minimum 0)
    - Youth with 0 commissary items are excluded from the report
    - Report organized by Dorm (Alpha, Bravo, Charlie, Delta) then Pod (1-4)
    - Includes room number for each youth
    
    Args:
        db: Database session
        start_date: Start date in YYYY-MM-DD format
        end_date: End date in YYYY-MM-DD format
    
    Returns:
        BytesIO: PDF file as bytes
    """
    from reportlab.lib.units import inch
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
        story, "Commissary Report", styles,
        date_range=(start_dt.strftime('%B %d, %Y'), end_dt.strftime('%B %d, %Y')),
    )
    
    # Get all active youth (status = 0) with their current room assignments
    all_youth = db.query(Youth).filter(Youth.status == 0).all()
    
    # Pre-fetch dropped outcome IDs (so we exclude dropped writeups from count)
    dropped_outcome_ids = [
        o.id for o in db.query(DisciplinaryBoardOutcome).filter(
            DisciplinaryBoardOutcome.outcome_type == DisciplinaryBoardOutcomeType.DROPPED
        ).all()
    ]
    
    # Organize youth by dorm and pod
    youth_by_location = {}  # {(dorm, pod): [youth_data]}
    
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
        
        # Extract phase number from phase string (e.g., "Phase 4" -> 4, "4" -> 4)
        phase_number = None
        try:
            # Try to extract number from phase string
            import re
            numbers = re.findall(r'\d+', phase_str)
            if numbers:
                phase_number = int(numbers[0])
        except:
            continue
            
        if phase_number is None:
            continue
        

        # Count writeups in date range for this youth (exclude dropped writeups)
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
        
        # Calculate commissary items (phase - writeups, minimum 0)
        commissary_items = max(0, phase_number - writeup_count)
        
        # Skip youth who get 0 commissary items
        if commissary_items == 0:
            continue
        
        # Group by dorm and pod
        dorm = current_assignment.dorm
        pod = current_assignment.pod
        
        location_key = (dorm, pod)
        if location_key not in youth_by_location:
            youth_by_location[location_key] = []
            
        youth_by_location[location_key].append({
            'name': f"{youth.last_name}, {youth.first_name}",
            'room': current_assignment.room_number,
            'phase': phase_number,
            'writeups': writeup_count,
            'commissary': commissary_items,
        })
    
    # Sort location keys by dorm (Alpha, Bravo, Charlie, Delta) then pod (1-4)
    dorm_order = {'Alpha': 1, 'Bravo': 2, 'Charlie': 3, 'Delta': 4}
    sorted_locations = sorted(
        youth_by_location.keys(),
        key=lambda x: (dorm_order.get(x[0], 999), x[1])
    )
    
    # Generate report for each dorm/pod combination
    first_section = True
    for dorm, pod in sorted_locations:
        youth_list = youth_by_location[(dorm, pod)]
        
        if not youth_list:
            continue
        
        # Sort by youth name within each pod
        youth_list.sort(key=lambda x: x['name'])
        
        # Add page break after first dorm section
        if not first_section:
            story.append(PageBreak())
        first_section = False
        
        # Choose heading style based on dorm
        heading_style = dorm_heading_styles.get(dorm, dorm_heading_styles['Alpha'])
        
        heading = Paragraph(f"{dorm} Dorm - Pod {pod} ({len(youth_list)} Youth)", heading_style)
        story.append(heading)
        story.append(Spacer(1, 0.2*inch))
        
        # Create table with Paragraph headers for word wrapping
        table_data = [
            [
                Paragraph('Youth Name', header_style),
                Paragraph('Room', header_style),
                Paragraph('Phase', header_style),
                Paragraph('Writeups', header_style),
                Paragraph('Commissary Items', header_style),
            ]
        ]
        
        for youth_data in youth_list:
            table_data.append([
                youth_data['name'],
                str(youth_data['room']),
                str(youth_data['phase']),
                str(youth_data['writeups']),
                str(youth_data['commissary']),
            ])
        
        # Create table with styling
        col_widths = [2.5*inch, 0.8*inch, 0.8*inch, 1.0*inch, 1.4*inch]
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
            ('ALIGN', (1, 1), (-1, -1), 'CENTER'),  # Numbers centered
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
        
        # Summary statistics for this pod
        total_commissary = sum(y['commissary'] for y in youth_list)
        
        summary_text = f"<b>Summary:</b> Total Commissary Items: {total_commissary}"
        summary = Paragraph(summary_text, styles['normal'])
        story.append(summary)
    
    # Build PDF
    return finalize(doc, story, buffer)
