"""
Case Manager Writeup Report PDF Generator
Generates PDF reports of writeups grouped by case manager, with each case manager on a new page
"""
from io import BytesIO
from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session


def generate_case_manager_writeup_report_pdf(
    db: Session,
    start_date: str,
    end_date: str
) -> BytesIO:
    """
    Generate a PDF report of writeups grouped by case manager.
    Each case manager starts on a new page.
    
    Args:
        db: Database session
        start_date: Start date in YYYY-MM-DD format
        end_date: End date in YYYY-MM-DD format
    
    Returns:
        BytesIO: PDF file as bytes
    """
    # Lazy import to avoid dependency errors at startup
    from reportlab.lib.pagesizes import letter
    from reportlab.lib.units import inch
    from reportlab.lib.colors import HexColor, black, whitesmoke, grey
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
    
    # Import models
    from ..models.writeup import Writeup, OffenseCategory
    from ..models.youth import Youth
    from ..models.staff import Staff
    
    # Parse dates
    start_dt = datetime.strptime(start_date, '%Y-%m-%d')
    end_dt = datetime.strptime(end_date, '%Y-%m-%d')
    end_dt = end_dt.replace(hour=23, minute=59, second=59)
    
    # Query writeups in date range
    writeups = db.query(Writeup).filter(
        Writeup.incident_date >= start_dt,
        Writeup.incident_date <= end_dt
    ).all()
    
    # Organize writeups by case manager -> youth
    case_manager_dict = {}
    total_writeups = len(writeups)
    
    for writeup in writeups:
        # Get youth and case manager info
        youth = db.query(Youth).filter(Youth.id == writeup.youth_id).first() if writeup.youth_id else None
        
        if youth:
            case_manager_id = youth.case_manager_id
            
            # Initialize case manager entry if not exists
            if case_manager_id not in case_manager_dict:
                if case_manager_id:
                    case_manager = db.query(Staff).filter(Staff.id == case_manager_id).first()
                    case_manager_dict[case_manager_id] = {
                        "id": case_manager.id,
                        "first_name": case_manager.first_name,
                        "last_name": case_manager.last_name,
                        "position": case_manager.position,
                        "youth": {}
                    }
                else:
                    # Unassigned case manager
                    case_manager_dict[case_manager_id] = {
                        "id": None,
                        "first_name": "Unassigned",
                        "last_name": "",
                        "position": None,
                        "youth": {}
                    }
            
            # Initialize youth entry if not exists
            youth_id = youth.id
            if youth_id not in case_manager_dict[case_manager_id]["youth"]:
                case_manager_dict[case_manager_id]["youth"][youth_id] = {
                    "id": youth.id,
                    "first_name": youth.first_name,
                    "last_name": youth.last_name,
                    "writeups": []
                }
            
            # Create writeup item
            offense_category = db.query(OffenseCategory).filter(
                OffenseCategory.id == writeup.offense_category_id
            ).first() if writeup.offense_category_id else None
            
            writeup_item = {
                "id": writeup.id,
                "incident_date": writeup.incident_date,
                "incident_time": writeup.incident_time,
                "incident_location": writeup.incident_location,
                "incident_description": writeup.incident_description,
                "offense_category_name": offense_category.category_name if offense_category else "N/A",
                "category_type": offense_category.category_type if offense_category else "N/A",
                "status": writeup.status,
                "issuing_staff_name": writeup.issuing_staff_name or "N/A"
            }
            
            case_manager_dict[case_manager_id]["youth"][youth_id]["writeups"].append(writeup_item)
    
    # Sort case managers by last name (unassigned at end)
    sorted_case_managers = sorted(
        case_manager_dict.items(),
        key=lambda x: (
            x[1]["last_name"] == "" if x[1]["last_name"] is not None else True,
            x[1]["last_name"],
            x[1]["first_name"]
        )
    )
    
    # Create PDF
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=0.75*inch,
        leftMargin=0.75*inch,
        topMargin=0.75*inch,
        bottomMargin=0.75*inch,
    )
    
    styles = getSampleStyleSheet()
    story = []
    
    # Define custom styles
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=HexColor('#1a237e'),
        spaceAfter=20,
        alignment=TA_CENTER,
        fontName='Helvetica-Bold'
    )
    
    subtitle_style = ParagraphStyle(
        'Subtitle',
        parent=styles['Normal'],
        fontSize=12,
        textColor=HexColor('#424242'),
        spaceAfter=30,
        alignment=TA_CENTER,
        fontName='Helvetica'
    )
    
    case_manager_style = ParagraphStyle(
        'CaseManagerHeader',
        parent=styles['Heading2'],
        fontSize=18,
        textColor=HexColor('#1976d2'),
        spaceAfter=15,
        spaceBefore=10,
        fontName='Helvetica-Bold'
    )
    
    youth_style = ParagraphStyle(
        'YouthHeader',
        parent=styles['Heading3'],
        fontSize=14,
        textColor=HexColor('#424242'),
        spaceAfter=10,
        spaceBefore=15,
        fontName='Helvetica-Bold'
    )
    
    normal_style = styles['Normal']
    
    # Title Page
    title = Paragraph("Case Manager Writeup Report", title_style)
    story.append(title)
    
    # Date range and metadata
    subtitle_text = f"Report Period: {start_dt.strftime('%B %d, %Y')} - {end_dt.strftime('%B %d, %Y')}"
    subtitle = Paragraph(subtitle_text, subtitle_style)
    story.append(subtitle)
    
    timestamp_text = f"Generated: {datetime.now().strftime('%B %d, %Y at %I:%M %p')}"
    timestamp = Paragraph(timestamp_text, subtitle_style)
    story.append(timestamp)
    
    # Summary statistics
    summary_text = f"<b>Total Writeups:</b> {total_writeups} | <b>Case Managers:</b> {len(case_manager_dict)}"
    summary = Paragraph(summary_text, subtitle_style)
    story.append(summary)
    story.append(Spacer(1, 0.5*inch))
    
    # Add case manager sections
    for idx, (cm_id, cm_data) in enumerate(sorted_case_managers):
        # Each case manager starts on a new page (except the first one)
        if idx > 0:
            story.append(PageBreak())
        
        # Case manager header
        cm_name = f"{cm_data['first_name']} {cm_data['last_name']}"
        if cm_data['position']:
            cm_name += f" - {cm_data['position']}"
        
        cm_header = Paragraph(cm_name, case_manager_style)
        story.append(cm_header)
        
        # Count total writeups for this case manager
        cm_writeup_count = sum(len(y["writeups"]) for y in cm_data["youth"].values())
        cm_info = Paragraph(f"<i>Total writeups: {cm_writeup_count} | Youth count: {len(cm_data['youth'])}</i>", normal_style)
        story.append(cm_info)
        story.append(Spacer(1, 0.2*inch))
        
        # Sort youth by last name
        sorted_youth = sorted(
            cm_data["youth"].values(),
            key=lambda y: (y["last_name"], y["first_name"])
        )
        
        # Add youth sections
        for youth_data in sorted_youth:
            # Youth header
            youth_name = f"{youth_data['first_name']} {youth_data['last_name']}"
            youth_header = Paragraph(youth_name, youth_style)
            story.append(youth_header)
            
            # Writeup count for this youth
            youth_writeup_count = len(youth_data["writeups"])
            youth_info = Paragraph(f"<i>Writeups in period: {youth_writeup_count}</i>", normal_style)
            story.append(youth_info)
            story.append(Spacer(1, 0.1*inch))
            
            # Sort writeups by date (most recent first)
            sorted_writeups = sorted(
                youth_data["writeups"],
                key=lambda w: w["incident_date"],
                reverse=True
            )
            
            # Create writeup table
            if sorted_writeups:
                # Table headers
                table_data = [
                    ['Date/Time', 'Location', 'Offense', 'Description', 'Status']
                ]
                
                # Add writeup rows
                for writeup in sorted_writeups:
                    date_str = writeup["incident_date"].strftime('%m/%d/%Y')
                    time_str = writeup["incident_time"] or "N/A"
                    datetime_str = f"{date_str}<br/>{time_str}"
                    
                    location = writeup["incident_location"] or "N/A"
                    
                    offense = f"{writeup['offense_category_name']}<br/><i>({writeup['category_type']})</i>"
                    
                    # Truncate description if too long
                    description = writeup["incident_description"] or "No description"
                    if len(description) > 150:
                        description = description[:147] + "..."
                    
                    status = writeup["status"]
                    
                    table_data.append([
                        Paragraph(datetime_str, normal_style),
                        Paragraph(location, normal_style),
                        Paragraph(offense, normal_style),
                        Paragraph(description, normal_style),
                        Paragraph(status, normal_style)
                    ])
                
                # Create table
                writeup_table = Table(
                    table_data,
                    colWidths=[1.0*inch, 0.8*inch, 1.3*inch, 2.9*inch, 0.8*inch]
                )
                
                # Style the table
                writeup_table.setStyle(TableStyle([
                    # Header row
                    ('BACKGROUND', (0, 0), (-1, 0), HexColor('#1976d2')),
                    ('TEXTCOLOR', (0, 0), (-1, 0), whitesmoke),
                    ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
                    ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                    ('FONTSIZE', (0, 0), (-1, 0), 10),
                    ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                    ('TOPPADDING', (0, 0), (-1, 0), 12),
                    
                    # Data rows
                    ('BACKGROUND', (0, 1), (-1, -1), HexColor('#f5f5f5')),
                    ('TEXTCOLOR', (0, 1), (-1, -1), black),
                    ('ALIGN', (0, 1), (-1, -1), 'LEFT'),
                    ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                    ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
                    ('FONTSIZE', (0, 1), (-1, -1), 9),
                    ('TOPPADDING', (0, 1), (-1, -1), 8),
                    ('BOTTOMPADDING', (0, 1), (-1, -1), 8),
                    ('LEFTPADDING', (0, 0), (-1, -1), 6),
                    ('RIGHTPADDING', (0, 0), (-1, -1), 6),
                    
                    # Grid
                    ('GRID', (0, 0), (-1, -1), 0.5, grey),
                    
                    # Alternate row colors
                    ('ROWBACKGROUNDS', (0, 1), (-1, -1), [HexColor('#ffffff'), HexColor('#f5f5f5')]),
                ]))
                
                story.append(writeup_table)
                story.append(Spacer(1, 0.3*inch))
    
    # Build PDF
    doc.build(story)
    buffer.seek(0)
    return buffer
