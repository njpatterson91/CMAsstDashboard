from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, Query
from fastapi.responses import StreamingResponse
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func, case, desc
import logging
import pandas as pd
import openpyxl
from openpyxl.styles import Font, Alignment, PatternFill
from openpyxl.utils import get_column_letter
from io import BytesIO
import re
from datetime import datetime, date, timedelta
import uuid
from app.schemas.phase_timeline import PhaseTimelineResponse, PhaseRecordWithTotals
from app.database import get_db
from app.utils.auth import get_current_user, require_role
from app.models.user import User
from app.models.phase_record import PhaseRecord
from app.models.youth import Youth
from app.models import Writeup, OffenseCategory, WriteupStatus, DisciplinaryBoardOutcome, DisciplinaryBoardOutcomeType

logger = logging.getLogger(__name__)

router = APIRouter()

SHEETS_TO_PARSE = ["Staff Secure", "Hardware Secure"]
EXPECTED_COLS = [
    "RESIDENT",
    "Points Lost",
    "Points Received",
    "Points Possible",
    "Percent %",
    "Phase",
    "Date off Red",
]
DATE_RANGE_RE = re.compile(r"(\d{1,2}/\d{1,2}/\d{2,4})\s*-\s*(\d{1,2}/\d{1,2}/\d{2,4})")


def parse_mmddyy(s: str) -> date:
    """Parse date string in MM/DD/YY or MM/DD/YYYY format"""
    s = str(s).strip()
    for fmt in ("%m/%d/%y", "%m/%d/%Y"):
        try:
            return datetime.strptime(s, fmt).date()
        except ValueError:
            pass
    raise ValueError(f"Unrecognized date: {s}")


def extract_week_range_from_title(title: str) -> tuple:
    """Extract start and end dates from title"""
    if not title:
        return None, None
    m = DATE_RANGE_RE.search(str(title))
    if not m:
        return None, None
    try:
        return parse_mmddyy(m.group(1)), parse_mmddyy(m.group(2))
    except ValueError:
        return None, None


def title_from_b1(file_bytes: bytes, sheet_name: str) -> str:
    """Get title from cell B1 of a sheet"""
    try:
        wb = openpyxl.load_workbook(BytesIO(file_bytes), data_only=True)
        if sheet_name not in wb.sheetnames:
            return None
        ws = wb[sheet_name]
        return ws["B1"].value
    except Exception:
        return None


def read_sheet_df(file_bytes: bytes, sheet_name: str) -> pd.DataFrame:
    """Read sheet data into DataFrame"""
    try:
        # Row 1 = title, Row 2 = header
        df = pd.read_excel(BytesIO(file_bytes), sheet_name=sheet_name, header=1, engine="openpyxl")
        df.columns = [str(c).strip() for c in df.columns]
        
        # Keep only expected columns that exist
        keep = [c for c in EXPECTED_COLS if c in df.columns]
        df = df[keep].copy()
        
        # Drop blanks
        if "RESIDENT" in df.columns:
            df["RESIDENT"] = df["RESIDENT"].astype(str).str.strip()
            df.loc[df["RESIDENT"].isin(["", "nan", "None"]), "RESIDENT"] = ""
            df = df[df["RESIDENT"] != ""]
        
        return df
    except Exception as e:
        return pd.DataFrame()


def parse_files(files: List[UploadFile]) -> pd.DataFrame:
    """Parse multiple Excel files and combine into single DataFrame"""
    rows = []
    
    for uf in files:
        file_bytes = uf.file.read()
        uf.file.seek(0)  # Reset file pointer
        
        for sheet in SHEETS_TO_PARSE:
            title = title_from_b1(file_bytes, sheet)
            if title is None:
                continue
            
            week_start, week_end = extract_week_range_from_title(title or "")
            
            df = read_sheet_df(file_bytes, sheet)
            if df.empty:
                continue
            
            df["SecurityType"] = sheet
            df["WeekStart"] = week_start
            df["WeekEnd"] = week_end
            df["SourceFile"] = uf.filename
            df["Title"] = str(title)
            
            rows.append(df)
    
    if not rows:
        return pd.DataFrame()
    
    all_df = pd.concat(rows, ignore_index=True)
    
    # Coerce numeric columns
    for col in ["Points Lost", "Points Received", "Points Possible", "Percent %"]:
        if col in all_df.columns:
            all_df[col] = pd.to_numeric(all_df[col], errors="coerce").fillna(0)
    
    # Parse dates
    if "Date off Red" in all_df.columns:
        all_df["Date off Red"] = pd.to_datetime(all_df["Date off Red"], errors="coerce")
    
    all_df.rename(columns={"RESIDENT": "YouthName"}, inplace=True)
    
    # Ensure week dates are datetime
    all_df["WeekStart"] = pd.to_datetime(all_df["WeekStart"], errors="coerce")
    all_df["WeekEnd"] = pd.to_datetime(all_df["WeekEnd"], errors="coerce")
    
    return all_df


def build_running_totals(df: pd.DataFrame) -> pd.DataFrame:
    """Calculate running totals for points"""
    df = df.copy()
    df["WeekStartSort"] = pd.to_datetime(df["WeekStart"], errors="coerce")
    df["WeekStartSort"] = df["WeekStartSort"].fillna(pd.Timestamp.max)
    
    df = df.sort_values(["YouthName", "SecurityType", "WeekStartSort", "SourceFile"], ascending=True)
    df["RunningReceived"] = df.groupby(["YouthName", "SecurityType"])["Points Received"].cumsum()
    df["RunningLost"] = df.groupby(["YouthName", "SecurityType"])["Points Lost"].cumsum()
    
    return df.drop(columns=["WeekStartSort"])


@router.post("/upload", response_model=PhaseTimelineResponse)
async def upload_phase_sheets(files: List[UploadFile] = File(...), db: Session = Depends(get_db), current_user: User = Depends(require_role("admin", "case_manager"))):
    """Upload and parse Phase Sheet Excel files"""
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")
    
    # Parse files
    df = parse_files(files)
    
    if df.empty:
        raise HTTPException(
            status_code=400,
            detail="No usable data found. Ensure sheets contain 'Staff Secure' or 'Hardware Secure' with expected headers."
        )
    
    # Build running totals
    df = build_running_totals(df)
    
    # Generate upload batch ID
    batch_id = str(uuid.uuid4())
    
    # Fetch all youth from database and create lookup dictionary
    all_youth = db.query(Youth).filter(Youth.is_deleted == False).all()  # noqa: E712
    youth_lookup = {}
    for youth in all_youth:
        # Create multiple lookup formats for flexible matching
        # Format 1: "LastName, FirstName" (standard)
        format1 = f"{youth.last_name}, {youth.first_name}"
        youth_lookup[format1.lower()] = youth.id
        
        # Format 2: "LastName,FirstName" (no space)
        format2 = f"{youth.last_name},{youth.first_name}"
        youth_lookup[format2.lower()] = youth.id
        
        # Format 3: "FirstName LastName"
        format3 = f"{youth.first_name} {youth.last_name}"
        youth_lookup[format3.lower()] = youth.id
        
        # Format 4: "LastName FirstName"
        format4 = f"{youth.last_name} {youth.first_name}"
        youth_lookup[format4.lower()] = youth.id
        
        # Format 5: "FirstName, LastName" (reversed with space)
        format5 = f"{youth.first_name}, {youth.last_name}"
        youth_lookup[format5.lower()] = youth.id
        
        # Format 6: "FirstName,LastName" (reversed no space)
        format6 = f"{youth.first_name},{youth.last_name}"
        youth_lookup[format6.lower()] = youth.id
    
    # Track warnings for missing youth
    warnings = []
    missing_youth = set()
    
    # Convert to response format and save to database
    records = []
    for _, row in df.iterrows():
        youth_name = str(row.get("YouthName", ""))
        
        # Try to find youth_id using lowercase comparison
        youth_id = youth_lookup.get(youth_name.lower())
        
        # Track missing youth
        if youth_id is None and youth_name not in missing_youth:
            missing_youth.add(youth_name)
            warnings.append(f"Youth not found in database: {youth_name}")
        
        record_dict = {
            "youth_name": youth_name,
            "youth_id": youth_id,  # Set FK to youth table
            "security_type": str(row.get("SecurityType", "")),
            "points_lost": float(row.get("Points Lost", 0)),
            "points_received": float(row.get("Points Received", 0)),
            "points_possible": float(row.get("Points Possible", 0)),
            "percent": float(row.get("Percent %", 0)),
            "phase": str(row.get("Phase", "")) if pd.notna(row.get("Phase")) else None,
            "date_off_red": row.get("Date off Red").date() if pd.notna(row.get("Date off Red")) else None,
            "week_start": row.get("WeekStart").date() if pd.notna(row.get("WeekStart")) else None,
            "week_end": row.get("WeekEnd").date() if pd.notna(row.get("WeekEnd")) else None,
            "source_file": str(row.get("SourceFile", "")),
            "title": str(row.get("Title", "")),
            "running_received": float(row.get("RunningReceived", 0)),
            "running_lost": float(row.get("RunningLost", 0)),
            "upload_batch_id": batch_id,
        }
        
        # Save to database
        db_record = PhaseRecord(**record_dict)
        db.add(db_record)
        
        # Add to response (exclude youth_id for response)
        response_dict = {k: v for k, v in record_dict.items() if k != "youth_id"}
        records.append(PhaseRecordWithTotals(**response_dict))
    
    # Commit all records
    db.commit()
    
    # Get unique youth names and security types
    youth_names = sorted(df["YouthName"].dropna().unique().tolist())
    security_types = sorted(df["SecurityType"].dropna().unique().tolist())
    
    return PhaseTimelineResponse(
        records=records,
        youth_names=youth_names,
        security_types=security_types,
        warnings=warnings,
        total_records=len(records),
        youth_count=len(youth_names)
    )


@router.get("/records", response_model=PhaseTimelineResponse)
async def get_phase_records(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    youth_name: Optional[str] = None,
    security_type: Optional[str] = None,
    batch_id: Optional[str] = None,
):
    """Retrieve saved phase timeline records with optional filters"""
    query = db.query(PhaseRecord)
    
    if youth_name:
        query = query.filter(PhaseRecord.youth_name == youth_name)
    if security_type:
        query = query.filter(PhaseRecord.security_type == security_type)
    if batch_id:
        query = query.filter(PhaseRecord.upload_batch_id == batch_id)
    
    db_records = query.order_by(
        PhaseRecord.youth_name,
        PhaseRecord.security_type,
        PhaseRecord.week_start
    ).all()
    
    if not db_records:
        return PhaseTimelineResponse(
            records=[],
            youth_names=[],
            security_types=[],
            warnings=[],
            total_records=0,
            youth_count=0
        )
    
    # Convert to response format
    records = [
        PhaseRecordWithTotals(
            youth_name=rec.youth_name,
            security_type=rec.security_type,
            points_lost=rec.points_lost or 0,
            points_received=rec.points_received or 0,
            points_possible=rec.points_possible or 0,
            percent=rec.percent or 0,
            phase=rec.phase,
            date_off_red=rec.date_off_red,
            week_start=rec.week_start,
            week_end=rec.week_end,
            source_file=rec.source_file or "",
            title=rec.title or "",
            running_received=rec.running_received or 0,
            running_lost=rec.running_lost or 0,
        )
        for rec in db_records
    ]
    
    # Get unique values for filters
    youth_names = sorted(list(set(rec.youth_name for rec in db_records if rec.youth_name)))
    security_types = sorted(list(set(rec.security_type for rec in db_records if rec.security_type)))
    
    return PhaseTimelineResponse(
        records=records,
        youth_names=youth_names,
        security_types=security_types,
        warnings=[],
        total_records=len(records),
        youth_count=len(youth_names)
    )


@router.delete("/records")
async def delete_phase_records(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "case_manager")),
    batch_id: Optional[str] = None,
):
    """Delete phase timeline records. If batch_id provided, deletes only that batch, otherwise deletes all."""
    if batch_id:
        count = db.query(PhaseRecord).filter(PhaseRecord.upload_batch_id == batch_id).delete()
    else:
        count = db.query(PhaseRecord).delete()
    
    db.commit()
    
    return {"message": f"Deleted {count} phase records", "count": count}


@router.delete("/records/week/{week_start_date}")
async def delete_week_records(
    week_start_date: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "case_manager")),
):
    """Delete all phase records for a specific week"""
    try:
        # Parse the date string
        week_date = datetime.strptime(week_start_date, "%Y-%m-%d").date()
        
        # Delete all records for that week
        count = db.query(PhaseRecord).filter(
            PhaseRecord.week_start == week_date
        ).delete()
        
        db.commit()
        
        return {
            "success": True,
            "message": f"Deleted {count} records for week starting {week_start_date}",
            "count": count
        }
    except Exception as e:
        db.rollback()
        logger.exception("Error deleting phase records")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/export-from-db")
async def export_from_database(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    youth_name: Optional[str] = None,
    security_type: Optional[str] = None,
):
    """Export saved phase timeline data from database as Excel"""
    query = db.query(PhaseRecord)
    
    if youth_name:
        query = query.filter(PhaseRecord.youth_name == youth_name)
    if security_type:
        query = query.filter(PhaseRecord.security_type == security_type)
    
    db_records = query.order_by(
        PhaseRecord.youth_name,
        PhaseRecord.security_type,
        PhaseRecord.week_start
    ).all()
    
    if not db_records:
        raise HTTPException(status_code=404, detail="No data found to export")
    
    # Convert database records to DataFrame
    records_data = []
    for rec in db_records:
        records_data.append({
            "YouthName": rec.youth_name,
            "SecurityType": rec.security_type,
            "Points Lost": rec.points_lost or 0,
            "Points Received": rec.points_received or 0,
            "Points Possible": rec.points_possible or 0,
            "Percent %": rec.percent or 0,
            "Phase": rec.phase,
            "Date off Red": rec.date_off_red,
            "WeekStart": rec.week_start,
            "WeekEnd": rec.week_end,
            "RunningReceived": rec.running_received or 0,
            "RunningLost": rec.running_lost or 0,
            "SourceFile": rec.source_file,
            "Title": rec.title,
        })
    
    df = pd.DataFrame(records_data)
    
    # Sort for export
    df = df.sort_values(["YouthName", "SecurityType", "WeekStart"], ascending=True)
    
    # Create pivot table
    pivot = df.pivot_table(
        index=["YouthName", "SecurityType"],
        columns=["WeekStart"],
        values="Points Received",
        aggfunc="first",
    ).reset_index()
    
    # Create Excel file in memory
    output = BytesIO()
    with pd.ExcelWriter(output, engine="openpyxl") as writer:
        df.to_excel(writer, sheet_name="LongData", index=False)
        pivot.to_excel(writer, sheet_name="Pivot_PointsReceived", index=False)
    
    output.seek(0)
    
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=phase_timeline_export.xlsx"}
    )


@router.post("/export")
async def export_timeline(files: List[UploadFile] = File(...), current_user: User = Depends(get_current_user)):
    """Export processed timeline data as Excel"""
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")
    
    # Parse files
    df = parse_files(files)
    
    if df.empty:
        raise HTTPException(status_code=400, detail="No usable data found")
    
    # Build running totals
    df = build_running_totals(df)
    
    # Sort for export
    df = df.sort_values(["YouthName", "SecurityType", "WeekStart", "SourceFile"], ascending=True)
    
    # Create pivot table
    pivot = df.pivot_table(
        index=["YouthName", "SecurityType"],
        columns=["WeekStart"],
        values="Points Received",
        aggfunc="first",
    ).reset_index()
    
    # Create Excel file in memory
    output = BytesIO()
    with pd.ExcelWriter(output, engine="openpyxl") as writer:
        df.to_excel(writer, sheet_name="LongData", index=False)
        pivot.to_excel(writer, sheet_name="Pivot_PointsReceived", index=False)
    
    output.seek(0)
    
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=phase_timeline_export.xlsx"}
    )


# ============== GENERATE PHASE SHEET ==============

POINTS_POSSIBLE = 1995  # Fixed weekly points possible


def _build_phase_sheet(ws, sheet_title: str, youth_data: list, start_date: date, end_date: date):
    """
    Build a single Phase Sheet worksheet matching the exact format:
    Row 1: Merged title in B1:G1
    Row 2: Headers (X, RESIDENT, Points Lost, Points Received, Points Possible, Percent %, Phase, Date off Red)
    Row 3+: Data rows with formulas
    """
    from app.utils.excel_styles import (
        THIN_BORDER, BOLD_FONT, DATA_FONT, CENTER,
        set_column_widths, style_header_row, style_cell,
    )

    phase_title_font = Font(bold=True, size=12)
    red_fill = PatternFill(start_color="FF0000", end_color="FF0000", fill_type="solid")
    red_font = Font(size=11, color="FFFFFF", bold=True)
    purple_fill = PatternFill(start_color="7030A0", end_color="7030A0", fill_type="solid")
    purple_font = Font(size=11, color="FFFFFF", bold=True)

    # Column widths matching the sample
    set_column_widths(ws, {"A": 6.5, "B": 23.1, "C": 13.1, "D": 11.7, "E": 11.0, "F": 11.4, "G": 15.5, "H": 10.7})

    # Row 1: Title (merged B1:G1)
    start_str = start_date.strftime("%-m/%-d/%y")
    end_str = end_date.strftime("%-m/%-d/%y")
    ws.merge_cells("B1:G1")
    title_cell = ws["B1"]
    title_cell.value = f"{sheet_title} {start_str}-{end_str}"
    title_cell.font = phase_title_font
    title_cell.alignment = CENTER

    # Row 2: Headers
    headers = ["X", "RESIDENT", "Points Lost", "Points Received", "Points Possible", "Percent %", "Phase", "Date off Red"]
    style_header_row(ws, 2, headers, font=BOLD_FONT, alignment=CENTER, border=THIN_BORDER)

    # Data rows starting at row 3
    for i, youth in enumerate(youth_data):
        row_num = 3 + i
        row_letter = str(row_num)
        points_lost = youth["points_lost"]
        is_high_points = points_lost >= 300
        on_red = youth.get("on_red", False)
        # 300+ points: red if on red phase, purple if not on red
        if is_high_points:
            if on_red:
                row_fill = red_fill
                row_font = red_font
            else:
                row_fill = purple_fill
                row_font = purple_font
        else:
            row_fill = None
            row_font = DATA_FONT

        # Col A: X (blank)
        cell_a = ws.cell(row=row_num, column=1)
        style_cell(cell_a, border=THIN_BORDER, fill=row_fill)

        # Col B: RESIDENT name ("LastName, FirstName")
        cell_b = ws.cell(row=row_num, column=2, value=youth["name"])
        style_cell(cell_b, font=row_font, border=THIN_BORDER, fill=row_fill)

        # Col C: Points Lost (integer or blank if 0)
        cell_c = ws.cell(row=row_num, column=3, value=points_lost if points_lost > 0 else None)
        style_cell(cell_c, font=row_font, border=THIN_BORDER, fill=row_fill)

        # Col D: Points Received = E - C (formula)
        cell_d = ws.cell(row=row_num, column=4)
        cell_d.value = f"=E{row_letter}-C{row_letter}"
        style_cell(cell_d, font=row_font, border=THIN_BORDER, fill=row_fill)

        # Col E: Points Possible (constant)
        cell_e = ws.cell(row=row_num, column=5, value=POINTS_POSSIBLE)
        style_cell(cell_e, font=row_font, border=THIN_BORDER, fill=row_fill)

        # Col F: Percent % = D/E (formula, formatted as %)
        cell_f = ws.cell(row=row_num, column=6)
        cell_f.value = f"=D{row_letter}/E{row_letter}"
        style_cell(cell_f, font=row_font, border=THIN_BORDER, fill=row_fill, number_format="0%")

        # Col G: Phase
        phase_val = youth.get("phase") or ""
        cell_g = ws.cell(row=row_num, column=7, value=phase_val)
        style_cell(cell_g, font=row_font, border=THIN_BORDER, fill=row_fill)

        # Col H: Date off Red
        date_off_red = youth.get("date_off_red")
        phase_freeze = youth.get("phase_freeze", False)
        phase_freeze_date = youth.get("phase_freeze_date")

        if phase_freeze and phase_freeze_date:
            cell_h = ws.cell(row=row_num, column=8, value=f"PF {phase_freeze_date.strftime('%-m/%-d/%Y')}")
            style_cell(cell_h, font=row_font, border=THIN_BORDER, fill=row_fill)
        elif date_off_red:
            cell_h = ws.cell(row=row_num, column=8, value=date_off_red)
            style_cell(cell_h, font=row_font, border=THIN_BORDER, fill=row_fill, number_format="mm-dd-yy")
        else:
            cell_h = ws.cell(row=row_num, column=8)
            style_cell(cell_h, font=row_font, border=THIN_BORDER, fill=row_fill, number_format="mm-dd-yy")


@router.get("/generate-phase-sheet")
async def generate_phase_sheet(
    start_date: str = Query(..., description="Week start date (YYYY-MM-DD)"),
    end_date: str = Query(..., description="Week end date (YYYY-MM-DD)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Generate a Phase Sheet Excel file matching the exact format used at the facility.
    Pulls youth roster, calculates points lost from writeups, and fills in phase data.
    """
    # Parse dates
    try:
        start_dt = datetime.strptime(start_date, "%Y-%m-%d").date()
        end_dt = datetime.strptime(end_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")

    if start_dt > end_dt:
        raise HTTPException(status_code=400, detail="start_date must be before end_date")

    # ----- Fetch active youth grouped by security level -----
    all_youth = (
        db.query(Youth)
        .filter(Youth.status == 0, Youth.is_deleted == False)  # noqa: E712  # active only
        .order_by(Youth.last_name, Youth.first_name)
        .all()
    )

    # ----- Calculate points lost per youth in the date range -----
    # Same logic as point-totals: exclude dropped, reduced = 25
    # Exclude PENDING_BOARD_REVIEW — only count finalized writeups
    statuses = [WriteupStatus.SUBMITTED, WriteupStatus.CLOSED]

    effective_points = case(
        (DisciplinaryBoardOutcome.outcome_type == DisciplinaryBoardOutcomeType.REDUCED, 25),
        else_=OffenseCategory.points,
    )

    dropped_subq = (
        db.query(DisciplinaryBoardOutcome.id)
        .filter(DisciplinaryBoardOutcome.outcome_type == DisciplinaryBoardOutcomeType.DROPPED)
    )

    start_datetime = datetime.combine(start_dt, datetime.min.time())
    end_datetime = datetime.combine(end_dt, datetime.max.time())

    points_query = (
        db.query(
            Writeup.youth_id,
            func.sum(effective_points).label("total_points"),
        )
        .join(OffenseCategory, Writeup.offense_category_id == OffenseCategory.id)
        .outerjoin(DisciplinaryBoardOutcome, Writeup.board_outcome_id == DisciplinaryBoardOutcome.id)
        .filter(Writeup.status.in_(statuses))
        .filter(Writeup.incident_date >= start_datetime)
        .filter(Writeup.incident_date <= end_datetime)
        .filter(
            ~Writeup.board_outcome_id.in_(dropped_subq)
            | (Writeup.board_outcome_id.is_(None))
        )
        .group_by(Writeup.youth_id)
    )

    points_map = {row.youth_id: int(row.total_points or 0) for row in points_query.all()}

    # ----- Get latest phase/date_off_red from phase_records as fallback -----
    # For each youth, find the most recent phase record (by week_start)
    latest_phase_records = {}
    for youth in all_youth:
        latest_record = (
            db.query(PhaseRecord)
            .filter(PhaseRecord.youth_id == youth.id)
            .order_by(desc(PhaseRecord.week_start))
            .first()
        )
        if latest_record:
            latest_phase_records[youth.id] = latest_record

    # ----- Build data per security level -----
    staff_secure_data = []
    hardware_secure_data = []

    for youth in all_youth:
        # Use youth model fields first, fall back to latest phase record
        latest_rec = latest_phase_records.get(youth.id)

        phase_val = youth.phase
        if not phase_val and latest_rec and latest_rec.phase:
            phase_val = latest_rec.phase

        date_off_red_val = youth.date_off_red
        if not date_off_red_val and latest_rec and latest_rec.date_off_red:
            date_off_red_val = latest_rec.date_off_red

        points_lost = points_map.get(youth.id, 0)

        # Determine if youth is currently on red phase
        phase_str = (phase_val or "").strip().lower()
        on_red = phase_str == "red"

        # If 300+ points, extend date_off_red by 7 days (next Monday)
        if points_lost >= 300 and date_off_red_val:
            date_off_red_val = date_off_red_val + timedelta(days=7)

        youth_entry = {
            "name": f"{youth.last_name}, {youth.first_name}",
            "points_lost": points_lost,
            "phase": phase_val,
            "date_off_red": date_off_red_val,
            "on_red": on_red,
            "phase_freeze": youth.phase_freeze or False,
            "phase_freeze_date": youth.phase_freeze_date,
        }

        sec = (youth.security_level or "").strip()
        if sec == "Staff Secure":
            staff_secure_data.append(youth_entry)
        elif sec == "Hardware Secure":
            hardware_secure_data.append(youth_entry)
        else:
            # Default to hardware secure if unset
            hardware_secure_data.append(youth_entry)

    # ----- Generate Excel workbook -----
    wb = openpyxl.Workbook()

    # Sheet 1: Staff Secure
    ws_staff = wb.active
    ws_staff.title = "Staff Secure"
    _build_phase_sheet(ws_staff, "Phase Sheet Staff Secure", staff_secure_data, start_dt, end_dt)

    # Sheet 2: Hardware Secure
    ws_hardware = wb.create_sheet(title="Hardware Secure")
    _build_phase_sheet(ws_hardware, "Phase Sheet Hardware Secure", hardware_secure_data, start_dt, end_dt)

    # Write to memory
    output = BytesIO()
    wb.save(output)
    output.seek(0)

    filename = f"Phase Sheet {start_dt.strftime('%-m.%-d')}-{end_dt.strftime('%-m.%-d')}.xlsx"

    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )