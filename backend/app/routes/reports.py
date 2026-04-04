"""
Reports API Routes
Various report generation endpoints
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import logging
from app.database import get_db
from app.utils.auth import get_current_user, require_role
from app.models.user import User
from app.utils.commissary_report_pdf import generate_commissary_report_pdf
from app.utils.wacky_wednesday_report_pdf import generate_wacky_wednesday_report_pdf
from app.utils.phase5_report_pdf import generate_phase5_report_pdf
from app.utils.cm_youth_detail_report_pdf import generate_cm_youth_detail_report_pdf
from datetime import datetime
import httpx
import os

logger = logging.getLogger(__name__)

router = APIRouter()

# JsReport service URL (configurable via env var)
JSREPORT_URL = os.getenv("JSREPORT_URL", "http://localhost:5488")


@router.get("/commissary/pdf")
async def export_commissary_report(
    start_date: str = Query(..., description="Start date in YYYY-MM-DD format"),
    end_date: str = Query(..., description="End date in YYYY-MM-DD format"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "case_manager")),
):
    """
    Generate commissary eligibility report.
    
    Report includes:
    - Youth name, room number, current phase, writeup count in date range
    - Commissary items (phase - writeups, minimum 0)
    - Dropped writeups are excluded from the count
    - Youth with 0 commissary items are excluded from the report
    - Organized by Dorm (Alpha, Bravo, Charlie, Delta) then Pod (1-4)
    - Only includes active youth (status = 0, not dismissed)
    - Only includes youth with active room assignments
    - Youth on Red level are excluded from the report
    
    Query Parameters:
    - start_date: Start date for writeup counting (YYYY-MM-DD)
    - end_date: End date for writeup counting (YYYY-MM-DD)
    
    Returns:
    - PDF file download
    """
    try:
        # Validate date format
        try:
            datetime.strptime(start_date, "%Y-%m-%d")
            datetime.strptime(end_date, "%Y-%m-%d")
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
        
        # Validate date range
        if datetime.strptime(start_date, "%Y-%m-%d") > datetime.strptime(end_date, "%Y-%m-%d"):
            raise HTTPException(status_code=400, detail="Start date must be before or equal to end date")
        
        # Generate PDF
        pdf_buffer = generate_commissary_report_pdf(
            db=db,
            start_date=start_date,
            end_date=end_date
        )
        
        # Generate filename
        filename = f"commissary_report_{start_date}_to_{end_date}.pdf"
        
        # Return as streaming response
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename={filename}"
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Error generating commissary report")
        raise HTTPException(status_code=500, detail="Error generating report")


@router.get("/wacky-wednesday/pdf")
async def export_wacky_wednesday_report(
    start_date: str = Query(..., description="Start date in YYYY-MM-DD format"),
    end_date: str = Query(..., description="End date in YYYY-MM-DD format"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "case_manager")),
):
    """
    Generate Wacky Wednesday eligibility report.

    Report includes:
    - Only youth with zero non-dropped writeups in the date range
    - Dropped writeups do not count against eligibility
    - Organized by Dorm (Alpha, Bravo, Charlie, Delta)
    - Only includes active youth (status = 0, not dismissed)
    - Only includes youth with active room assignments
    - Youth on Red level are excluded from the report
    """
    try:
        # Validate date format
        try:
            datetime.strptime(start_date, "%Y-%m-%d")
            datetime.strptime(end_date, "%Y-%m-%d")
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")

        # Validate date range
        if datetime.strptime(start_date, "%Y-%m-%d") > datetime.strptime(end_date, "%Y-%m-%d"):
            raise HTTPException(status_code=400, detail="Start date must be before or equal to end date")

        # Generate PDF
        pdf_buffer = generate_wacky_wednesday_report_pdf(
            db=db,
            start_date=start_date,
            end_date=end_date
        )

        # Generate filename
        filename = f"wacky_wednesday_report_{start_date}_to_{end_date}.pdf"

        # Return as streaming response
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename={filename}"
            }
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Error generating wacky wednesday report")
        raise HTTPException(status_code=500, detail="Error generating report")


@router.get("/phase5/pdf")
async def export_phase5_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "case_manager")),
):
    """
    Generate a PDF listing all active youth currently on Phase 5,
    organized by dorm and pod.

    No date range needed — uses each youth's most recent phase record
    and current active room assignment.
    """
    try:
        pdf_buffer = generate_phase5_report_pdf(db=db)
        today = datetime.now().strftime("%Y-%m-%d")
        filename = f"phase5_by_dorm_{today}.pdf"
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"},
        )
    except Exception as e:
        logger.exception("Error generating Phase 5 report")
        raise HTTPException(status_code=500, detail="Error generating report")


@router.get("/youth-roster/excel")
async def export_youth_roster_excel(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "case_manager")),
):
    """
    Export an Excel roster of all active youth, sorted alphabetically,
    separated into sheets by security level (Staff Secure / Hardware Secure).
    Name format: Last, First (single cell).
    """
    from io import BytesIO
    from openpyxl import Workbook
    from app.models.youth import Youth
    from app.utils.excel_styles import (
        THIN_BORDER, DATA_FONT, BLUE_FILL, WHITE_BOLD_FONT, CENTER_VERT,
        set_column_widths, style_cell,
    )

    youth_list = (
        db.query(Youth)
        .filter(Youth.status == 0, Youth.is_deleted == False)  # noqa: E712
        .order_by(Youth.last_name, Youth.first_name)
        .all()
    )

    staff_secure = [y for y in youth_list if y.security_level == "Staff Secure"]
    hardware_secure = [y for y in youth_list if y.security_level == "Hardware Secure"]
    unassigned = [y for y in youth_list if y.security_level not in ("Staff Secure", "Hardware Secure")]

    wb = Workbook()

    def build_sheet(ws, title: str, youth: list):
        ws.title = title
        set_column_widths(ws, {"A": 8, "B": 35})

        # Header row
        ws["A1"] = "#"
        ws["B1"] = "Name (Last, First)"
        for cell in [ws["A1"], ws["B1"]]:
            style_cell(cell, font=WHITE_BOLD_FONT, fill=BLUE_FILL, alignment=CENTER_VERT, border=THIN_BORDER)

        for i, y in enumerate(youth, start=1):
            row = i + 1
            num_cell = ws.cell(row=row, column=1, value=i)
            style_cell(num_cell, font=DATA_FONT, alignment=CENTER_VERT, border=THIN_BORDER)
            name_cell = ws.cell(row=row, column=2, value=f"{y.last_name}, {y.first_name}")
            style_cell(name_cell, font=DATA_FONT, border=THIN_BORDER)

    # Staff Secure sheet (first = default sheet)
    build_sheet(wb.active, "Staff Secure", staff_secure)

    # Hardware Secure sheet
    build_sheet(wb.create_sheet(), "Hardware Secure", hardware_secure)

    # Unassigned sheet (only if any)
    if unassigned:
        build_sheet(wb.create_sheet(), "Unassigned", unassigned)

    output = BytesIO()
    wb.save(output)
    output.seek(0)

    today = datetime.now().strftime("%Y-%m-%d")
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=youth_roster_{today}.xlsx"},
    )


@router.get("/daily-headcount/pdf")
async def export_daily_headcount_report(
    date: str = Query(
        default=None,
        description="Date in YYYY-MM-DD format (defaults to today)",
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "case_manager")),
):
    """
    Generate a Daily Headcount PDF via JsReport.

    Counts all active youth by dorm and pod for a given date.
    The HTML template is rendered by JsReport (chrome-pdf recipe);
    FastAPI queries the DB, shapes the data, and proxies the
    resulting PDF back to the caller.

    Query Parameters:
        date: Optional date string (YYYY-MM-DD). Defaults to today.

    Returns:
        PDF file download
    """
    from io import BytesIO
    from sqlalchemy import and_, desc
    from app.models.youth import Youth
    from app.models.room_assignment import RoomAssignment

    # Default to today
    if date is None:
        report_date = datetime.now()
    else:
        try:
            report_date = datetime.strptime(date, "%Y-%m-%d")
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")

    # Query active youth with active room assignments
    active_youth = db.query(Youth).filter(Youth.status == 0, Youth.is_deleted == False).all()  # noqa: E712

    # Organize by dorm -> pod
    dorm_pod_map: dict[str, dict[str, list]] = {}

    for youth in active_youth:
        assignment = db.query(RoomAssignment).filter(
            and_(
                RoomAssignment.youth_id == youth.id,
                RoomAssignment.is_active == True,
            )
        ).first()

        if not assignment:
            continue

        dorm = assignment.dorm or "Unassigned"
        pod = str(assignment.pod or "?")

        if dorm not in dorm_pod_map:
            dorm_pod_map[dorm] = {}
        if pod not in dorm_pod_map[dorm]:
            dorm_pod_map[dorm][pod] = []

        dorm_pod_map[dorm][pod].append({
            "name": f"{youth.last_name}, {youth.first_name}",
            "room": assignment.room_number,
        })

    # Shape data for JsReport template
    dorm_colors = {
        "Alpha": "#2e7d32",
        "Bravo": "#1976d2",
        "Charlie": "#d32f2f",
        "Delta": "#f57c00",
    }
    dorm_order = {"Alpha": 1, "Bravo": 2, "Charlie": 3, "Delta": 4}

    dorms_payload = []
    grand_total = 0

    for dorm in sorted(dorm_pod_map.keys(), key=lambda d: dorm_order.get(d, 999)):
        pods_data = []
        dorm_total = 0

        for pod in sorted(dorm_pod_map[dorm].keys()):
            youth_list = sorted(dorm_pod_map[dorm][pod], key=lambda y: y["name"])
            pods_data.append({
                "pod": pod,
                "count": len(youth_list),
                "youth": youth_list,
            })
            dorm_total += len(youth_list)

        dorms_payload.append({
            "name": dorm,
            "color": dorm_colors.get(dorm, "#607d8b"),
            "total": dorm_total,
            "pods": pods_data,
        })
        grand_total += dorm_total

    template_data = {
        "date": report_date.strftime("%B %d, %Y"),
        "generated": datetime.now().strftime("%B %d, %Y at %I:%M %p"),
        "grandTotal": grand_total,
        "dorms": dorms_payload,
    }

    # Call JsReport to render the PDF
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{JSREPORT_URL}/api/report",
                json={
                    "template": {"name": "daily-headcount"},
                    "data": template_data,
                },
            )
            response.raise_for_status()
    except httpx.ConnectError:
        logger.error("Cannot connect to JsReport at %s", JSREPORT_URL)
        raise HTTPException(
            status_code=503,
            detail="Report rendering service (JsReport) is not running. Start it with: cd jsreport && node server.js",
        )
    except httpx.HTTPStatusError as e:
        logger.error("JsReport returned %s: %s", e.response.status_code, e.response.text[:500])
        raise HTTPException(status_code=502, detail="Report rendering failed")
    except Exception as e:
        logger.exception("Unexpected error calling JsReport")
        raise HTTPException(status_code=500, detail="Error generating report")

    # Stream the PDF back
    pdf_buffer = BytesIO(response.content)
    date_str = report_date.strftime("%Y-%m-%d")
    filename = f"daily_headcount_{date_str}.pdf"

    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/cm-youth-detail/pdf")
async def export_cm_youth_detail_report(
    start_date: str = Query(..., description="Start date in YYYY-MM-DD format"),
    end_date: str = Query(..., description="End date in YYYY-MM-DD format"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "case_manager")),
):
    """
    Generate a comprehensive Case Manager Youth Detail report.

    For each case manager, shows every assigned youth with:
    - Full writeup details (date, location, offense, description,
      youth statement, staff notes, status) within the date range
    - Visitations (date, visitor name, relation) within the date range
    - Last 4 phase records with point totals (regardless of date range)

    Each case manager starts on a new page. Youth without a case
    manager are grouped under "Unassigned" at the end.
    """
    try:
        try:
            datetime.strptime(start_date, "%Y-%m-%d")
            datetime.strptime(end_date, "%Y-%m-%d")
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")

        if datetime.strptime(start_date, "%Y-%m-%d") > datetime.strptime(end_date, "%Y-%m-%d"):
            raise HTTPException(status_code=400, detail="Start date must be before or equal to end date")

        pdf_buffer = generate_cm_youth_detail_report_pdf(
            db=db,
            start_date=start_date,
            end_date=end_date,
        )

        filename = f"cm_youth_detail_report_{start_date}_to_{end_date}.pdf"

        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"},
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Error generating CM Youth Detail report")
        raise HTTPException(status_code=500, detail="Error generating report")
