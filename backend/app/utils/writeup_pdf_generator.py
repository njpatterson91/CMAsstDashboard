"""
Writeup Report PDF Generator using ReportLab
Generates professional PDF reports for youth writeups, organized by security level
"""

from datetime import datetime, timedelta
from io import BytesIO
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_

# Lazy imports for reportlab to avoid import errors if not installed
def get_reportlab_imports():
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import letter
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import inch
    from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, PageBreak
    from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
    
    return {
        'colors': colors,
        'letter': letter,
        'getSampleStyleSheet': getSampleStyleSheet,
        'ParagraphStyle': ParagraphStyle,
        'inch': inch,
        'SimpleDocTemplate': SimpleDocTemplate,
        'Table': Table,
        'TableStyle': TableStyle,
        'Paragraph': Paragraph,
        'Spacer': Spacer,
        'PageBreak': PageBreak,
        'TA_CENTER': TA_CENTER,
        'TA_LEFT': TA_LEFT,
        'TA_RIGHT': TA_RIGHT
    }


def generate_writeup_report_pdf(
    db: Session,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    youth_id: Optional[int] = None
) -> BytesIO:
    """
    Generate a comprehensive writeup report PDF
    
    Args:
        db: Database session
        start_date: Start date in YYYY-MM-DD format (optional)
        end_date: End date in YYYY-MM-DD format (optional)
        youth_id: Filter by specific youth (optional)
        
    Returns:
        BytesIO object containing the PDF
    """
    
    # Import models here to avoid circular imports
    from ..models.writeup import Writeup
    from ..models.youth import Youth
    
    # Get reportlab components
    rl = get_reportlab_imports()
    
    # Parse dates or use defaults (last 30 days)
    if start_date:
        start_dt = datetime.strptime(start_date, '%Y-%m-%d')
    else:
        start_dt = datetime.now() - timedelta(days=30)
    
    if end_date:
        end_dt = datetime.strptime(end_date, '%Y-%m-%d').replace(hour=23, minute=59, second=59)
    else:
        end_dt = datetime.now()
    
    # Query writeups with filters
    query = db.query(Writeup).join(Youth)
    
    # Apply date filters
    query = query.filter(
        and_(
            Writeup.incident_date >= start_dt,
            Writeup.incident_date <= end_dt
        )
    )
    
    # Apply youth filter if specified
    if youth_id:
        query = query.filter(Writeup.youth_id == youth_id)
    
    # Get all writeups
    all_writeups = query.all()
    
    # Create PDF buffer
    buffer = BytesIO()
    doc = rl['SimpleDocTemplate'](
        buffer,
        pagesize=rl['letter'],
        rightMargin=0.75*rl['inch'],
        leftMargin=0.75*rl['inch'],
        topMargin=0.75*rl['inch'],
        bottomMargin=0.75*rl['inch']
    )
    
    # Container for PDF elements
    elements = []
    
    # Define styles
    styles = rl['getSampleStyleSheet']()
    title_style = rl['ParagraphStyle'](
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=rl['colors'].HexColor('#1a237e'),
        spaceAfter=30,
        alignment=rl['TA_CENTER'],
        fontName='Helvetica-Bold'
    )
    
    heading_style = rl['ParagraphStyle'](
        'CustomHeading',
        parent=styles['Heading2'],
        fontSize=16,
        textColor=rl['colors'].HexColor('#1976d2'),
        spaceAfter=12,
        spaceBefore=12,
        fontName='Helvetica-Bold'
    )
    
    subheading_style = rl['ParagraphStyle'](
        'CustomSubHeading',
        parent=styles['Heading3'],
        fontSize=14,
        textColor=rl['colors'].HexColor('#424242'),
        spaceAfter=10,
        spaceBefore=10,
        fontName='Helvetica-Bold'
    )
    
    normal_style = styles['Normal']
    
    # Title
    title = rl['Paragraph']("Youth Writeup Report", title_style)
    elements.append(title)
    
    # Subtitle with date range
    subtitle_text = f"Report Period: {start_dt.strftime('%B %d, %Y')} - {end_dt.strftime('%B %d, %Y')}"
    if youth_id and all_writeups:
        youth = all_writeups[0].youth
        subtitle_text += f"<br/>Youth: {youth.first_name} {youth.last_name}"
    
    subtitle = rl['Paragraph'](subtitle_text, normal_style)
    elements.append(subtitle)
    
    # Timestamp
    timestamp_text = f"Generated: {datetime.now().strftime('%B %d, %Y at %I:%M %p')}"
    timestamp = rl['Paragraph'](timestamp_text, normal_style)
    elements.append(timestamp)
    elements.append(rl['Spacer'](1, 0.3*rl['inch']))
    
    # Summary Statistics
    total_writeups = len(all_writeups)
    
    # Group by security level for statistics
    hardware_secure_count = 0
    staff_secure_count = 0
    other_count = 0
    
    for writeup in all_writeups:
        if writeup.youth and writeup.youth.security_level == "Hardware Secure":
            hardware_secure_count += 1
        elif writeup.youth and writeup.youth.security_level == "Staff Secure":
            staff_secure_count += 1
        else:
            other_count += 1
    
    # Summary table
    summary_heading = rl['Paragraph']("Report Summary", heading_style)
    elements.append(summary_heading)
    
    summary_data = [
        ['Category', 'Count'],
        ['Total Writeups', str(total_writeups)],
        ['Hardware Secure', str(hardware_secure_count)],
        ['Staff Secure', str(staff_secure_count)],
        ['Other/Unspecified', str(other_count)]
    ]
    
    summary_table = rl['Table'](summary_data, colWidths=[4*rl['inch'], 2*rl['inch']])
    summary_table.setStyle(rl['TableStyle']([
        ('BACKGROUND', (0, 0), (-1, 0), rl['colors'].HexColor('#1976d2')),
        ('TEXTCOLOR', (0, 0), (-1, 0), rl['colors'].whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 12),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), rl['colors'].beige),
        ('GRID', (0, 0), (-1, -1), 1, rl['colors'].black),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 10),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [rl['colors'].white, rl['colors'].lightgrey])
    ]))
    
    elements.append(summary_table)
    elements.append(rl['Spacer'](1, 0.5*rl['inch']))
    
    if total_writeups == 0:
        no_data_text = rl['Paragraph']("No writeups found for the specified date range.", normal_style)
        elements.append(no_data_text)
    else:
        # Group writeups by security level
        writeups_by_security_level = {
            'Hardware Secure': [],
            'Staff Secure': [],
            'Other': []
        }
        
        for writeup in all_writeups:
            if writeup.youth:
                security_level = writeup.youth.security_level or 'Other'
                if security_level not in writeups_by_security_level:
                    writeups_by_security_level['Other'].append(writeup)
                else:
                    writeups_by_security_level[security_level].append(writeup)
            else:
                writeups_by_security_level['Other'].append(writeup)
        
        # Process each security level
        for security_level in ['Hardware Secure', 'Staff Secure', 'Other']:
            security_writeups = writeups_by_security_level[security_level]
            
            if not security_writeups:
                continue
            
            # Add page break before new security level (except first)
            if elements[-1] != rl['Spacer'](1, 0.5*rl['inch']):
                elements.append(rl['PageBreak']())
            
            # Security level header
            security_heading = rl['Paragraph'](
                f"{security_level} Writeups ({len(security_writeups)})",
                heading_style
            )
            elements.append(security_heading)
            elements.append(rl['Spacer'](1, 0.2*rl['inch']))
            
            # Group by youth and sort alphabetically
            writeups_by_youth = {}
            for writeup in security_writeups:
                if writeup.youth:
                    youth_key = f"{writeup.youth.last_name}, {writeup.youth.first_name}"
                    if youth_key not in writeups_by_youth:
                        writeups_by_youth[youth_key] = []
                    writeups_by_youth[youth_key].append(writeup)
                else:
                    # Handle writeups without youth
                    youth_key = "Unknown Youth"
                    if youth_key not in writeups_by_youth:
                        writeups_by_youth[youth_key] = []
                    writeups_by_youth[youth_key].append(writeup)
            
            # Sort youth alphabetically
            sorted_youth = sorted(writeups_by_youth.keys())
            
            # Process each youth
            for youth_name in sorted_youth:
                youth_writeups = writeups_by_youth[youth_name]
                
                # Sort writeups by date and time
                youth_writeups.sort(key=lambda w: (
                    w.incident_date,
                    w.incident_time or "00:00"
                ))
                
                # Youth subheading
                youth_subheading = rl['Paragraph'](
                    f"{youth_name} ({len(youth_writeups)} writeup{'s' if len(youth_writeups) != 1 else ''})",
                    subheading_style
                )
                elements.append(youth_subheading)
                
                # Create table for writeups with wrapped text
                table_data = [
                    ['Date', 'Time', 'Offense', 'Description', 'Status']
                ]
                
                # Define a style for table cells with wrapping
                cell_style = rl['ParagraphStyle'](
                    'TableCell',
                    parent=normal_style,
                    fontSize=9,
                    leading=11,
                    leftIndent=0,
                    rightIndent=0,
                    spaceBefore=0,
                    spaceAfter=0
                )
                
                for writeup in youth_writeups:
                    date_str = writeup.incident_date.strftime('%m/%d/%Y') if writeup.incident_date else 'N/A'
                    time_str = writeup.incident_time or 'N/A'
                    offense_text = writeup.offense_category.category_name if writeup.offense_category else 'N/A'
                    status = writeup.status or 'N/A'
                    
                    # Wrap offense and description in Paragraphs for text wrapping
                    offense_para = rl['Paragraph'](offense_text, cell_style)
                    description_text = writeup.incident_description or 'No description provided'
                    description_para = rl['Paragraph'](description_text, cell_style)
                    
                    table_data.append([
                        date_str,
                        time_str,
                        offense_para,
                        description_para,
                        status
                    ])
                
                # Create and style table
                # Adjusted column widths to prevent bleeding and ensure proper wrapping
                col_widths = [0.8*rl['inch'], 0.6*rl['inch'], 1.5*rl['inch'], 2.8*rl['inch'], 0.8*rl['inch']]
                writeup_table = rl['Table'](table_data, colWidths=col_widths)
                writeup_table.setStyle(rl['TableStyle']([
                    ('BACKGROUND', (0, 0), (-1, 0), rl['colors'].HexColor('#424242')),
                    ('TEXTCOLOR', (0, 0), (-1, 0), rl['colors'].whitesmoke),
                    ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                    ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                    ('FONTSIZE', (0, 0), (-1, 0), 10),
                    ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
                    ('TOPPADDING', (0, 0), (-1, 0), 8),
                    ('BACKGROUND', (0, 1), (-1, -1), rl['colors'].white),
                    ('GRID', (0, 0), (-1, -1), 0.5, rl['colors'].grey),
                    ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
                    ('FONTSIZE', (0, 1), (-1, -1), 9),
                    ('ROWBACKGROUNDS', (0, 1), (-1, -1), [rl['colors'].white, rl['colors'].lightgrey]),
                    ('VALIGN', (0, 0), (-1, -1), 'TOP'),  # Changed to TOP for proper text wrapping
                    ('LEFTPADDING', (0, 0), (-1, -1), 6),
                    ('RIGHTPADDING', (0, 0), (-1, -1), 6),
                    ('TOPPADDING', (0, 1), (-1, -1), 6),
                    ('BOTTOMPADDING', (0, 1), (-1, -1), 6)
                ]))
                
                elements.append(writeup_table)
                elements.append(rl['Spacer'](1, 0.3*rl['inch']))
    
    # Build PDF
    doc.build(elements)
    buffer.seek(0)
    
    return buffer
