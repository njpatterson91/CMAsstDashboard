"""
Writeup report endpoints — point totals, case-manager report, PDF exports.

Extracted from writeups.py for single-responsibility.
All endpoints are mounted under /api/writeups/ via the main router.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, case, desc
import logging
from datetime import datetime
from typing import Optional

from app.database import get_db
from app.utils.auth import get_current_user
from app.models.user import User
from app.models import Writeup, Youth, Staff, OffenseCategory, WriteupStatus, DisciplinaryBoardOutcome, DisciplinaryBoardOutcomeType
from app.models.phase_record import PhaseRecord
from app.schemas import (
    WriteupReportItem, YouthReportItem,
    CaseManagerReportItem, CaseManagerWriteupsReport,
)
from app.utils.writeup_pdf_generator import generate_writeup_report_pdf
from app.utils.case_manager_report_pdf import generate_case_manager_writeup_report_pdf

logger = logging.getLogger(__name__)

router = APIRouter()


# ============== POINT TOTALS ==============

@router.get("/point-totals/")
async def get_point_totals(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    include_draft: bool = Query(True),
    include_pending: bool = Query(True),
    security_level: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get point totals for all youth in date range."""
    statuses = []
    if include_draft:
        statuses.append(WriteupStatus.DRAFT)
    if include_pending:
        statuses.append(WriteupStatus.PENDING_BOARD_REVIEW)
    statuses.extend([WriteupStatus.SUBMITTED, WriteupStatus.CLOSED])

    # Calculate effective points:
    # - Dropped writeups are excluded entirely
    # - Reduced writeups count as 25 points regardless of original offense points
    # - All other writeups use their offense category points
    effective_points = case(
        (DisciplinaryBoardOutcome.outcome_type == DisciplinaryBoardOutcomeType.REDUCED, 25),
        else_=OffenseCategory.points,
    )

    query = (
        db.query(
            Youth.id,
            Youth.first_name,
            Youth.last_name,
            Youth.security_level,
            func.sum(effective_points).label("total_points"),
        )
        .join(Writeup, Youth.id == Writeup.youth_id)
        .join(OffenseCategory, Writeup.offense_category_id == OffenseCategory.id)
        .outerjoin(DisciplinaryBoardOutcome, Writeup.board_outcome_id == DisciplinaryBoardOutcome.id)
        .filter(Writeup.status.in_(statuses))
        .filter(
            # Exclude dropped writeups
            ~Writeup.board_outcome_id.in_(
                db.query(DisciplinaryBoardOutcome.id).filter(
                    DisciplinaryBoardOutcome.outcome_type == DisciplinaryBoardOutcomeType.DROPPED
                )
            )
            | (Writeup.board_outcome_id.is_(None))
        )
    )

    if start_date:
        try:
            start_dt = datetime.strptime(start_date, "%Y-%m-%d")
            query = query.filter(Writeup.incident_date >= start_dt)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid start_date format. Use YYYY-MM-DD")
    if end_date:
        try:
            end_dt = datetime.strptime(end_date, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
            query = query.filter(Writeup.incident_date <= end_dt)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid end_date format. Use YYYY-MM-DD")
    if security_level:
        query = query.filter(Youth.security_level == security_level)

    query = query.group_by(Youth.id, Youth.first_name, Youth.last_name, Youth.security_level)
    query = query.order_by(Youth.last_name, Youth.first_name)

    return [
        {
            "youth_id": row.id,
            "first_name": row.first_name,
            "last_name": row.last_name,
            "full_name": f"{row.last_name}, {row.first_name}",
            "security_level": row.security_level,
            "total_points": int(row.total_points or 0),
        }
        for row in query.all()
    ]


# ============== POINT TOTALS WITH DETAILS ==============

@router.get("/point-totals-detail/")
async def get_point_totals_detail(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    include_draft: bool = Query(True),
    include_pending: bool = Query(True),
    security_level: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get point totals for all youth with individual writeup details.
    Includes ALL writeups (including dropped) so the UI can show them,
    but only non-dropped writeups contribute to totals.
    Reduced writeups show as 25 points.
    """
    statuses = []
    if include_draft:
        statuses.append(WriteupStatus.DRAFT)
    if include_pending:
        statuses.append(WriteupStatus.PENDING_BOARD_REVIEW)
    statuses.extend([WriteupStatus.SUBMITTED, WriteupStatus.CLOSED])

    # Parse dates
    start_dt = None
    end_dt = None
    if start_date:
        try:
            start_dt = datetime.strptime(start_date, "%Y-%m-%d")
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid start_date format. Use YYYY-MM-DD")
    if end_date:
        try:
            end_dt = datetime.strptime(end_date, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid end_date format. Use YYYY-MM-DD")

    # Fetch all matching writeups with related data
    query = (
        db.query(Writeup)
        .options(
            joinedload(Writeup.youth),
            joinedload(Writeup.offense_category),
            joinedload(Writeup.board_outcome),
            joinedload(Writeup.issuing_staff),
        )
        .filter(Writeup.status.in_(statuses), Writeup.is_deleted == False)  # noqa: E712
    )
    if start_dt:
        query = query.filter(Writeup.incident_date >= start_dt)
    if end_dt:
        query = query.filter(Writeup.incident_date <= end_dt)
    if security_level:
        query = query.join(Youth, Writeup.youth_id == Youth.id).filter(Youth.security_level == security_level)

    writeups = query.all()

    # Build a lookup of latest phase records per youth (fallback for NULL youth fields)
    _latest_phase_cache: dict = {}
    def _get_latest_phase(yid: int):
        if yid not in _latest_phase_cache:
            rec = db.query(PhaseRecord).filter(PhaseRecord.youth_id == yid).order_by(desc(PhaseRecord.week_start)).first()
            _latest_phase_cache[yid] = rec
        return _latest_phase_cache[yid]

    # Group by youth
    youth_map: dict = {}
    for w in writeups:
        if not w.youth:
            continue
        yid = w.youth.id
        if yid not in youth_map:
            latest_rec = _get_latest_phase(yid)
            phase_val = w.youth.phase
            if not phase_val and latest_rec and latest_rec.phase:
                phase_val = latest_rec.phase
            date_off_red_val = w.youth.date_off_red
            if not date_off_red_val and latest_rec and latest_rec.date_off_red:
                date_off_red_val = latest_rec.date_off_red

            youth_map[yid] = {
                "youth_id": yid,
                "first_name": w.youth.first_name,
                "last_name": w.youth.last_name,
                "full_name": f"{w.youth.last_name}, {w.youth.first_name}",
                "security_level": w.youth.security_level,
                "phase": phase_val,
                "date_off_red": date_off_red_val.isoformat() if date_off_red_val else None,
                "total_points": 0,
                "writeups": [],
            }

        offense = w.offense_category
        outcome = w.board_outcome
        outcome_type = outcome.outcome_type.value if outcome else None
        is_dropped = outcome_type == "Dropped"
        is_reduced = outcome_type == "Reduced"

        original_points = offense.points if offense else 0
        effective_pts = 0 if is_dropped else (25 if is_reduced else original_points)

        if not is_dropped:
            youth_map[yid]["total_points"] += effective_pts

        youth_map[yid]["writeups"].append({
            "writeup_id": w.id,
            "incident_date": w.incident_date.isoformat() if w.incident_date else None,
            "incident_location": w.incident_location,
            "offense_category": offense.category_name if offense else None,
            "category_type": offense.category_type.value if offense and offense.category_type else None,
            "original_points": original_points,
            "effective_points": effective_pts,
            "board_outcome": outcome_type,
            "is_dropped": is_dropped,
            "is_reduced": is_reduced,
            "status": w.status,
            "issuing_staff_name": w.issuing_staff_name or (
                f"{w.issuing_staff.first_name} {w.issuing_staff.last_name}" if w.issuing_staff else None
            ),
            "incident_description": w.incident_description,
        })

    # Sort youth by last name, first name; sort writeups by date
    result = sorted(youth_map.values(), key=lambda y: (y["last_name"], y["first_name"]))
    for youth in result:
        youth["writeups"].sort(key=lambda w: w["incident_date"] or "")
        youth["writeup_count"] = len(youth["writeups"])
        youth["active_writeup_count"] = sum(1 for w in youth["writeups"] if not w["is_dropped"])

    return result


# ============== PDF EXPORT ==============

@router.get("/export/pdf")
async def export_writeups_pdf(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    youth_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Export writeups as a PDF report."""
    try:
        pdf_buffer = generate_writeup_report_pdf(db=db, start_date=start_date, end_date=end_date, youth_id=youth_id)
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        if youth_id:
            youth = db.query(Youth).filter(Youth.id == youth_id).first()
            if youth:
                filename = f"writeup_report_{youth.last_name}_{youth.first_name}_{timestamp}.pdf"
            else:
                filename = f"writeup_report_{timestamp}.pdf"
        elif start_date and end_date:
            filename = f"writeup_report_{start_date}_to_{end_date}.pdf"
        else:
            filename = f"writeup_report_{timestamp}.pdf"

        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"},
        )
    except Exception as e:
        logger.exception("Error generating PDF")
        raise HTTPException(status_code=500, detail="Error generating PDF")


# ============== CASE MANAGER REPORT ==============

@router.get("/reports/case-manager", response_model=CaseManagerWriteupsReport)
async def get_case_manager_writeups_report(
    start_date: str = Query(..., description="Start date YYYY-MM-DD"),
    end_date: str = Query(..., description="End date YYYY-MM-DD"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get writeups within a date range, grouped by case manager."""
    try:
        start_dt = datetime.strptime(start_date, "%Y-%m-%d")
        end_dt = datetime.strptime(end_date, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")

    writeups = (
        db.query(Writeup)
        .options(
            joinedload(Writeup.youth),
            joinedload(Writeup.offense_category),
        )
        .filter(Writeup.incident_date >= start_dt, Writeup.incident_date <= end_dt, Writeup.is_deleted == False)  # noqa: E712
        .all()
    )

    case_manager_dict: dict = {}
    total_writeups = len(writeups)

    for writeup in writeups:
        youth = writeup.youth
        if not youth:
            continue

        cm_id = youth.case_manager_id
        if cm_id not in case_manager_dict:
            if cm_id:
                cm = db.query(Staff).filter(Staff.id == cm_id).first()
                case_manager_dict[cm_id] = {
                    "id": cm.id, "first_name": cm.first_name,
                    "last_name": cm.last_name, "position": cm.position,
                    "youth": {},
                }
            else:
                case_manager_dict[cm_id] = {
                    "id": None, "first_name": "Unassigned",
                    "last_name": "", "position": None, "youth": {},
                }

        if youth.id not in case_manager_dict[cm_id]["youth"]:
            case_manager_dict[cm_id]["youth"][youth.id] = {
                "id": youth.id, "first_name": youth.first_name,
                "last_name": youth.last_name, "writeups": [],
            }

        offense = writeup.offense_category
        case_manager_dict[cm_id]["youth"][youth.id]["writeups"].append({
            "id": writeup.id,
            "incident_date": writeup.incident_date,
            "incident_time": writeup.incident_time,
            "incident_location": writeup.incident_location,
            "incident_description": writeup.incident_description,
            "offense_category_name": offense.category_name if offense else None,
            "category_type": offense.category_type if offense else None,
            "status": writeup.status,
            "issuing_staff_name": writeup.issuing_staff_name,
        })

    case_managers = []
    for cm_data in case_manager_dict.values():
        youth_list = [
            YouthReportItem(
                id=y["id"], first_name=y["first_name"],
                last_name=y["last_name"],
                writeups=[WriteupReportItem(**w) for w in y["writeups"]],
            )
            for y in cm_data["youth"].values()
        ]
        youth_list.sort(key=lambda y: (y.last_name, y.first_name))
        case_managers.append(CaseManagerReportItem(
            id=cm_data["id"], first_name=cm_data["first_name"],
            last_name=cm_data["last_name"], position=cm_data["position"],
            youth=youth_list,
        ))

    case_managers.sort(key=lambda cm: (cm.last_name == "" if cm.last_name else True, cm.last_name, cm.first_name))

    return CaseManagerWriteupsReport(
        start_date=start_dt, end_date=end_dt,
        case_managers=case_managers, total_writeups=total_writeups,
    )


@router.get("/reports/case-manager/pdf")
async def export_case_manager_writeups_report_pdf(
    start_date: str = Query(...),
    end_date: str = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Export case manager writeup report as PDF."""
    try:
        try:
            datetime.strptime(start_date, "%Y-%m-%d")
            datetime.strptime(end_date, "%Y-%m-%d")
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")

        pdf_buffer = generate_case_manager_writeup_report_pdf(db=db, start_date=start_date, end_date=end_date)
        filename = f"case_manager_writeup_report_{start_date}_to_{end_date}.pdf"

        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"},
        )
    except Exception as e:
        logger.exception("Error generating PDF")
        raise HTTPException(status_code=500, detail="Error generating PDF")
