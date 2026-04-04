"""
Visitation Report PDF Generator
Generates comprehensive PDF reports for scheduled visitations
"""
from io import BytesIO
from datetime import datetime, timedelta
from typing import Optional
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import and_
from app.models import Visitation, Youth, ApprovedVisitor


def generate_visitation_report_pdf(
    db: Session,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    youth_id: Optional[int] = None
):
    """
    Generate a PDF report of visitations for a given date range.
    
    Args:
        db: Database session
        start_date: Start of date range (defaults to current week)
        end_date: End of date range (defaults to current week + 1 week)
        youth_id: Optional filter by specific youth
    
    Returns:
        BytesIO: PDF file as bytes
    """
    # Lazy import to avoid dependency errors at startup
    from reportlab.lib.pagesizes import letter, landscape
    from reportlab.lib.units import inch
    from reportlab.lib.colors import HexColor, black, whitesmoke
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether, PageBreak
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.enums import TA_CENTER, TA_LEFT
    
    # Default date range if not provided
    if not start_date:
        today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
        # Get upcoming Saturday
        days_until_saturday = (5 - today.weekday()) % 7
        if days_until_saturday == 0:
            days_until_saturday = 7
        start_date = today + timedelta(days=days_until_saturday)
    
    if not end_date:
        end_date = start_date + timedelta(days=7)
    
    # Query visitations
    query = db.query(Visitation).options(
        joinedload(Visitation.youth),
        joinedload(Visitation.approved_visitor)
    ).filter(
        and_(
            Visitation.visit_date >= start_date,
            Visitation.visit_date < end_date
        )
    )
    
    if youth_id:
        query = query.filter(Visitation.youth_id == youth_id)
    
    visitations = query.order_by(Visitation.visit_date, Visitation.youth_id).all()
    
    # Create PDF
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=landscape(letter),
        rightMargin=0.5*inch,
        leftMargin=0.5*inch,
        topMargin=0.5*inch,
        bottomMargin=0.5*inch,
    )
    
    styles = getSampleStyleSheet()
    story = []
    
    # Group visitations by security level and date
    visitations_by_security = {
        'Hardware Secure': {},
        'Staff Secure': {},
        'Other': {}  # For youth without security level
    }
    
    for v in visitations:
        if v.youth and v.youth.security_level:
            security = v.youth.security_level
        else:
            security = 'Other'
        
        # Ensure security level exists in our structure
        if security not in visitations_by_security:
            visitations_by_security[security] = {}
        
        date_key = v.visit_date.strftime('%Y-%m-%d')
        if date_key not in visitations_by_security[security]:
            visitations_by_security[security][date_key] = []
        visitations_by_security[security][date_key].append(v)
    
    # Create detailed schedule
    if visitations:
        # Security level header style
        security_header_style = ParagraphStyle(
            'SecurityHeader',
            parent=styles['Heading2'],
            fontSize=18,
            textColor=HexColor('#1976d2'),
            spaceAfter=15,
            spaceBefore=25,
            fontName='Helvetica-Bold',
            borderPadding=10,
            borderWidth=2,
            borderColor=HexColor('#1976d2')
        )
        
        # Day header style
        day_header_style = ParagraphStyle(
            'DayHeader',
            parent=styles['Heading3'],
            fontSize=14,
            textColor=HexColor('#424242'),
            spaceAfter=10,
            spaceBefore=15,
            fontName='Helvetica-Bold'
        )
        
        # Iterate through security levels (Staff Secure first)
        for security_level in ['Staff Secure', 'Hardware Secure', 'Other']:
            if security_level not in visitations_by_security or not visitations_by_security[security_level]:
                continue
            
            # Force Hardware Secure to start on a new page
            if security_level == 'Hardware Secure':
                story.append(PageBreak())
            
            # Security level section header
            security_header = Paragraph(f"<b>{security_level}</b>", security_header_style)
            story.append(security_header)
            story.append(Spacer(1, 0.15*inch))
            
            # Iterate through dates within this security level
            sorted_dates = sorted(visitations_by_security[security_level].keys())
            for idx, date_str in enumerate(sorted_dates):
                # Add page break for each new date (except first in security level)
                if idx > 0:
                    story.append(PageBreak())
                
                date_obj = datetime.strptime(date_str, '%Y-%m-%d')
                day_name = date_obj.strftime('%A, %B %d, %Y')
                
                # Day header
                day_header = Paragraph(f"<b>{day_name}</b>", day_header_style)
                story.append(day_header)
                story.append(Spacer(1, 0.1*inch))
                
                # Group visitations by youth for this day
                visitations_by_youth = {}
                for v in visitations_by_security[security_level][date_str]:
                    youth_name = f"{v.youth.last_name}, {v.youth.first_name}" if v.youth else "Unknown"
                    if youth_name not in visitations_by_youth:
                        visitations_by_youth[youth_name] = []
                    visitations_by_youth[youth_name].append(v)
                
                # Create a separate table for each youth
                for youth_name in sorted(visitations_by_youth.keys()):
                    table_data = []
                    table_styles = [
                        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                        ('LEFTPADDING', (0, 0), (-1, -1), 4),
                        ('RIGHTPADDING', (0, 0), (-1, -1), 4),
                        ('TOPPADDING', (0, 0), (-1, -1), 4),
                        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                        ('BOX', (0, 0), (-1, -1), 1.5, black),  # Black border around entire table
                    ]
                    
                    row_num = 0
                    
                    # Youth name header row (spans all 6 columns)
                    table_data.append([youth_name, '', '', '', '', ''])
                    table_styles.extend([
                        ('BACKGROUND', (0, row_num), (-1, row_num), HexColor('#1976d2')),
                        ('TEXTCOLOR', (0, row_num), (-1, row_num), HexColor('#ffffff')),
                        ('FONTNAME', (0, row_num), (-1, row_num), 'Helvetica-Bold'),
                        ('FONTSIZE', (0, row_num), (-1, row_num), 11),
                        ('SPAN', (0, row_num), (-1, row_num)),
                    ])
                    row_num += 1
                    
                    # Add visitor rows for this youth
                    for v in visitations_by_youth[youth_name]:
                        if v.approved_visitor:
                            visitor_name = f"{v.approved_visitor.last_name}, {v.approved_visitor.first_name}"
                            relation = v.approved_visitor.relation_to_youth or "Unknown Relation"
                        else:
                            visitor_name = v.visitor_name or "Unknown"
                            relation = "Unknown Relation"
                        
                        # Visitor name and relation row (spans all 6 columns)
                        visitor_info = f"{visitor_name} - {relation}"
                        table_data.append([visitor_info, '', '', '', '', ''])
                        table_styles.extend([
                            ('BACKGROUND', (0, row_num), (-1, row_num), whitesmoke),
                            ('FONTNAME', (0, row_num), (-1, row_num), 'Helvetica-Bold'),
                            ('FONTSIZE', (0, row_num), (-1, row_num), 9),
                            ('SPAN', (0, row_num), (-1, row_num)),
                            ('GRID', (0, row_num), (-1, row_num), 0.5, HexColor('#cccccc')),
                        ])
                        row_num += 1
                        
                        # Column header row
                        table_data.append(['Signature', 'Time ID Checked', 'Search Complete', 'Time In', 'Time Out', 'Staff Initials'])
                        table_styles.extend([
                            ('BACKGROUND', (0, row_num), (-1, row_num), HexColor('#e0e0e0')),
                            ('FONTNAME', (0, row_num), (-1, row_num), 'Helvetica-Bold'),
                            ('FONTSIZE', (0, row_num), (-1, row_num), 7),
                            ('GRID', (0, row_num), (-1, row_num), 0.5, HexColor('#cccccc')),
                            ('ALIGN', (0, row_num), (-1, row_num), 'CENTER'),
                        ])
                        row_num += 1
                        
                        # Blank row for filling in
                        table_data.append(['', '', '', '', '', ''])
                        table_styles.extend([
                            ('BACKGROUND', (0, row_num), (-1, row_num), HexColor('#ffffff')),
                            ('GRID', (0, row_num), (-1, row_num), 0.5, HexColor('#cccccc')),
                        ])
                        row_num += 1
                    
                    # Create and style this youth's table with 6 columns
                    # Column widths: Signature (larger), Time ID/Search (smaller), others (medium)
                    if table_data:
                        col_widths = [2.75*inch, 1.1*inch, 1.1*inch, 1.7*inch, 1.7*inch, 1.7*inch]
                        visitation_table = Table(table_data, colWidths=col_widths)
                        visitation_table.setStyle(TableStyle(table_styles))
                        # Wrap in KeepTogether to prevent page splits
                        story.append(KeepTogether(visitation_table))
                        story.append(Spacer(1, 0.15*inch))  # Space between tables
                
                story.append(Spacer(1, 0.1*inch))
    else:
        # No visitations message
        no_data_style = ParagraphStyle(
            'NoData',
            parent=styles['Normal'],
            fontSize=12,
            textColor=HexColor('#666666'),
            alignment=TA_CENTER,
            spaceAfter=20
        )
        no_data = Paragraph("<i>No visitations scheduled for this period.</i>", no_data_style)
        story.append(no_data)
    
    # Build PDF
    try:
        doc.build(story)
        pdf_bytes = buffer.getvalue()
        buffer.close()
        return pdf_bytes
    except Exception as build_error:
        # If building fails, return error info
        raise Exception(f"Failed to build PDF: {str(build_error)}")
