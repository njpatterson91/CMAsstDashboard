"""
Pending Board Review Writeup PDF Generator
Generates PDF reports for writeups flagged as Pending_Board_Review
Organized by security level (Hardware/Staff), then youth name, then date
"""
from io import BytesIO
from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session


def generate_pending_board_review_pdf(db: Session) -> BytesIO:
    """
    Generate a PDF report of all writeups with status 'Pending_Board_Review'.
    Organized by security level (Hardware Secure / Staff Secure), then by youth name alphabetically,
    then by date.
    
    Args:
        db: Database session
    
    Returns:
        BytesIO: PDF file as bytes
    """
    from reportlab.lib.units import inch
    from reportlab.lib.colors import HexColor, black, whitesmoke, grey
    from reportlab.platypus import Paragraph, Spacer, Table, TableStyle, PageBreak
    from reportlab.lib.styles import ParagraphStyle

    from .pdf_base import get_base_styles, create_doc, add_title_block, finalize
    
    # Import models
    from ..models.writeup import Writeup
    from ..models.youth import Youth
    
    # Query all writeups with status 'Pending_Board_Review'
    writeups = db.query(Writeup).filter(
        Writeup.status == 'Pending_Board_Review'
    ).all()
    
    total_writeups = len(writeups)
    
    # Create PDF
    buffer, doc, story = create_doc()
    styles = get_base_styles()
    
    security_level_style = ParagraphStyle(
        'SecurityLevelHeader',
        parent=styles['sample']['Heading2'],
        fontSize=18,
        textColor=HexColor('#1976d2'),
        spaceAfter=15,
        spaceBefore=10,
        fontName='Helvetica-Bold'
    )
    
    youth_style = ParagraphStyle(
        'YouthHeader',
        parent=styles['sample']['Heading3'],
        fontSize=14,
        textColor=HexColor('#424242'),
        spaceAfter=10,
        spaceBefore=15,
        fontName='Helvetica-Bold'
    )
    
    cell_style = styles['cell']
    
    # Title block
    add_title_block(
        story, "Pending Board Review Writeups", styles,
        subtitle_text=f"<b>Total Pending Board Review Writeups:</b> {total_writeups}",
    )
    
    if total_writeups == 0:
        no_data = Paragraph("No writeups currently pending board review.", styles['normal'])
        story.append(no_data)
    else:
        # Group writeups by security level
        writeups_by_security_level = {
            'Hardware Secure': [],
            'Staff Secure': [],
            'Other': []
        }
        
        for writeup in writeups:
            if writeup.youth:
                security_level = writeup.youth.security_level or 'Other'
                if security_level not in writeups_by_security_level:
                    writeups_by_security_level['Other'].append(writeup)
                else:
                    writeups_by_security_level[security_level].append(writeup)
            else:
                writeups_by_security_level['Other'].append(writeup)
        
        # Process each security level (Hardware Secure first, then Staff Secure)
        first_section = True
        for security_level in ['Hardware Secure', 'Staff Secure', 'Other']:
            security_writeups = writeups_by_security_level[security_level]
            
            if not security_writeups:
                continue
            
            # Add page break before new security level (except first)
            if not first_section:
                story.append(PageBreak())
            first_section = False
            
            # Security level header
            security_heading = Paragraph(
                f"{security_level} ({len(security_writeups)} writeup{'s' if len(security_writeups) != 1 else ''})",
                security_level_style
            )
            story.append(security_heading)
            story.append(Spacer(1, 0.2*inch))
            
            # Group by youth and sort alphabetically
            writeups_by_youth = {}
            for writeup in security_writeups:
                if writeup.youth:
                    youth_key = f"{writeup.youth.last_name}, {writeup.youth.first_name}"
                    youth_id = writeup.youth.id
                    if youth_key not in writeups_by_youth:
                        writeups_by_youth[youth_key] = {
                            'youth_id': youth_id,
                            'writeups': []
                        }
                    writeups_by_youth[youth_key]['writeups'].append(writeup)
                else:
                    # Handle writeups without youth
                    youth_key = "Unknown Youth"
                    if youth_key not in writeups_by_youth:
                        writeups_by_youth[youth_key] = {
                            'youth_id': None,
                            'writeups': []
                        }
                    writeups_by_youth[youth_key]['writeups'].append(writeup)
            
            # Sort youth alphabetically
            sorted_youth = sorted(writeups_by_youth.keys())
            
            # Process each youth
            for youth_name in sorted_youth:
                youth_data = writeups_by_youth[youth_name]
                youth_writeups = youth_data['writeups']
                
                # Sort writeups by date and time
                youth_writeups.sort(key=lambda w: (
                    w.incident_date,
                    w.incident_time or "00:00"
                ))
                
                # Youth subheading
                youth_subheading = Paragraph(
                    f"{youth_name} ({len(youth_writeups)} writeup{'s' if len(youth_writeups) != 1 else ''})",
                    youth_style
                )
                story.append(youth_subheading)
                
                # Create table for writeups
                table_data = [
                    ['Date', 'Time', 'Location', 'Offense', 'Description']
                ]
                
                for writeup in youth_writeups:
                    date_str = writeup.incident_date.strftime('%m/%d/%Y') if writeup.incident_date else 'N/A'
                    time_str = writeup.incident_time or 'N/A'
                    location_str = writeup.incident_location or 'N/A'
                    offense_text = writeup.offense_category.category_name if writeup.offense_category else 'N/A'
                    
                    # Add category type if available
                    if writeup.offense_category:
                        offense_text = f"{offense_text}<br/><i>({writeup.offense_category.category_type})</i>"
                    
                    offense_para = Paragraph(offense_text, cell_style)
                    description_text = writeup.incident_description or 'No description provided'
                    description_para = Paragraph(description_text, cell_style)
                    
                    table_data.append([
                        date_str,
                        time_str,
                        location_str,
                        offense_para,
                        description_para
                    ])
                
                # Create and style table
                col_widths = [0.7*inch, 0.5*inch, 0.7*inch, 1.4*inch, 3.2*inch]
                writeup_table = Table(table_data, colWidths=col_widths)
                writeup_table.setStyle(TableStyle([
                    # Header row
                    ('BACKGROUND', (0, 0), (-1, 0), HexColor('#d32f2f')),
                    ('TEXTCOLOR', (0, 0), (-1, 0), whitesmoke),
                    ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
                    ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                    ('FONTSIZE', (0, 0), (-1, 0), 10),
                    ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
                    ('TOPPADDING', (0, 0), (-1, 0), 8),
                    
                    # Data rows
                    ('BACKGROUND', (0, 1), (-1, -1), HexColor('#ffffff')),
                    ('TEXTCOLOR', (0, 1), (-1, -1), black),
                    ('ALIGN', (0, 1), (-1, -1), 'LEFT'),
                    ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                    ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
                    ('FONTSIZE', (0, 1), (-1, -1), 9),
                    ('LEFTPADDING', (0, 0), (-1, -1), 6),
                    ('RIGHTPADDING', (0, 0), (-1, -1), 6),
                    ('TOPPADDING', (0, 1), (-1, -1), 6),
                    ('BOTTOMPADDING', (0, 1), (-1, -1), 6),
                    
                    # Grid
                    ('GRID', (0, 0), (-1, -1), 0.5, grey),
                    
                    # Alternate row colors
                    ('ROWBACKGROUNDS', (0, 1), (-1, -1), [HexColor('#ffffff'), HexColor('#f5f5f5')]),
                ]))
                
                story.append(writeup_table)
                story.append(Spacer(1, 0.3*inch))
    
    # Build PDF
    return finalize(doc, story, buffer)
