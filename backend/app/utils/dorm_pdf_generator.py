from io import BytesIO
from sqlalchemy.orm import Session
from app.models import RoomAssignment, Youth


def generate_dorm_assignments_pdf(db: Session):
    """
    Generate a PDF with dorm assignments in 10x3 grid format.
    Each pod gets its own page.
    """
    # Lazy import to avoid dependency errors at startup
    from reportlab.lib.pagesizes import letter, landscape
    from reportlab.lib.units import inch
    from reportlab.lib.colors import HexColor, black
    from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, PageBreak
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.enums import TA_CENTER
    
    # Fetch all data
    assignments = db.query(RoomAssignment).all()
    youth_dict = {y.id: y for y in db.query(Youth).all()}
    
    # Create PDF
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=landscape(letter),
        rightMargin=0.4*inch,
        leftMargin=0.4*inch,
        topMargin=0.4*inch,
        bottomMargin=0.4*inch,
    )
    
    styles = getSampleStyleSheet()
    story = []
    
    # Define dorm/pod structure
    dorms_pods = {
        'Alpha': [1, 2, 3, 4],
        'Bravo': [1, 2, 3, 4],
        'Charlie': [1, 2],
        'Delta': [1, 2],
    }
    
    # Generate pages for each dorm/pod
    for dorm in ['Alpha', 'Bravo', 'Charlie', 'Delta']:
        for pod in dorms_pods[dorm]:
            # Add title
            title_style = styles['Heading2']
            title_text = Paragraph(f"<b>{dorm} Dorm - Pod {pod}</b>", title_style)
            story.append(title_text)
            story.append(Spacer(1, 0.15*inch))
            
            # Get all rooms for this pod (12 rooms normally)
            pod_assignments = {
                a.room_number: a for a in assignments 
                if a.dorm == dorm and a.pod == pod
            }
            
            # Create 10x3 grid (10 columns, 3 rows)
            table_data = []
            room_num = 1
            for row in range(3):  # 3 rows
                row_cells = []
                for col in range(10):  # 10 columns
                    if room_num <= 12:  # Only 12 rooms per pod
                        assignment = pod_assignments.get(room_num)
                        youth = youth_dict.get(assignment.youth_id) if assignment else None
                        
                        if youth:
                            cell_text = f"{room_num}<br/>{youth.first_name} {youth.last_name}"
                        else:
                            cell_text = f"{room_num}<br/>Empty"
                        
                        row_cells.append(cell_text)
                        room_num += 1
                    else:
                        row_cells.append("")
                
                table_data.append(row_cells)
            
            # Create table
            try:
                table = Table(table_data, colWidths=[0.66*inch]*10, rowHeights=[0.95*inch]*3)
                
                # Build style commands list
                style_commands = [
                    ('BORDER', (0, 0), (-1, -1), 0.5, black),
                    ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                    ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                    ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
                    ('FONTSIZE', (0, 0), (-1, -1), 7),
                ]
                
                # Color code occupied rooms
                room_num = 1
                for row in range(3):
                    for col in range(10):
                        if room_num <= 12:
                            assignment = pod_assignments.get(room_num)
                            if assignment and assignment.youth_id:
                                # Green for occupied
                                style_commands.append(
                                    ('BACKGROUND', (col, row), (col, row), HexColor('#90EE90'))
                                )
                            else:
                                # Light gray for empty
                                style_commands.append(
                                    ('BACKGROUND', (col, row), (col, row), HexColor('#E8E8E8'))
                                )
                            room_num += 1
                
                table.setStyle(TableStyle(style_commands))
                story.append(table)
            except Exception as e:
                story.append(Paragraph(f"<i>Error rendering table: {str(e)}</i>", styles['Normal']))
            
            # Add page break after each pod (except the last one will be handled at the end)
            story.append(PageBreak())
    
    # Remove last page break if it exists
    while story and isinstance(story[-1], PageBreak):
        story.pop()
    
    # Build PDF
    try:
        doc.build(story)
    except Exception as build_error:
        # If building fails, return empty PDF
        raise Exception(f"Failed to build PDF: {str(build_error)}")
    
    buffer.seek(0)
    return buffer.getvalue()
