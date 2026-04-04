from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import logging
from datetime import datetime
from io import BytesIO
from app.database import get_db
from app.utils.auth import get_current_user, require_role
from app.models.user import User
from app.models import Visitation, Youth, ApprovedVisitor
from app.schemas import VisitationCreate, VisitationUpdate, VisitationResponse
from app.services import VisitationService
from app.utils.visitation_pdf_generator import generate_visitation_report_pdf
from typing import List, Optional

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/", response_model=List[VisitationResponse])
async def list_visitations(
    youth_id: int = None,
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(200, ge=1, le=1000, description="Maximum number of records to return"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all visitations with optional youth filtering"""
    filters = []
    if youth_id:
        filters.append(Visitation.youth_id == youth_id)
    return VisitationService.list(db, skip=skip, limit=limit, filters=filters, order_by=Visitation.visit_date.desc())


@router.get("/{visitation_id}", response_model=VisitationResponse)
async def get_visitation(visitation_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get a specific visitation"""
    return VisitationService.get_or_404(db, visitation_id, label="Visitation")


@router.post("/", response_model=VisitationResponse)
async def create_visitation(visitation: VisitationCreate, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Create a new visitation record"""
    return VisitationService.create_visitation(db, visitation)


@router.put("/{visitation_id}", response_model=VisitationResponse)
async def update_visitation(visitation_id: int, visitation: VisitationUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Update a visitation record"""
    return VisitationService.update(db, visitation_id, visitation)


@router.delete("/{visitation_id}")
async def delete_visitation(visitation_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Delete a visitation record"""
    VisitationService.delete(db, visitation_id)
    return {"message": "Visitation deleted successfully"}


@router.get("/export/pdf")
async def export_visitation_report(
    start_date: Optional[str] = Query(None, description="Start date (YYYY-MM-DD)"),
    end_date: Optional[str] = Query(None, description="End date (YYYY-MM-DD)"),
    youth_id: Optional[int] = Query(None, description="Filter by youth ID"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Export visitation schedule as a PDF report.
    If no dates provided, defaults to upcoming weekend.
    """
    try:
        # Parse dates if provided
        start_dt = datetime.strptime(start_date, '%Y-%m-%d') if start_date else None
        end_dt = datetime.strptime(end_date, '%Y-%m-%d') if end_date else None
        
        # Generate PDF
        pdf_bytes = generate_visitation_report_pdf(
            db=db,
            start_date=start_dt,
            end_date=end_dt,
            youth_id=youth_id
        )
        
        # Create filename
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        if youth_id:
            youth = db.query(Youth).filter(Youth.id == youth_id, Youth.is_deleted == False).first()  # noqa: E712
            youth_name = f"{youth.last_name}_{youth.first_name}" if youth else "Unknown"
            filename = f"visitation_report_{youth_name}_{timestamp}.pdf"
        else:
            filename = f"visitation_report_{timestamp}.pdf"
        
        # Return PDF as streaming response
        pdf_io = BytesIO(pdf_bytes)
        
        return StreamingResponse(
            iter([pdf_io.getvalue()]),
            media_type='application/pdf',
            headers={
                'Content-Disposition': f'attachment; filename="{filename}"'
            }
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail="Invalid date format")
    except Exception as e:
        logger.exception("PDF Export Error")
        raise HTTPException(status_code=500, detail="Error generating PDF")

