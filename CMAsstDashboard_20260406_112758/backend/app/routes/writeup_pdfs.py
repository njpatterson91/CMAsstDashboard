"""
Writeup PDF endpoints — upload, preview, split, serve, merge.

Extracted from writeups.py for single-responsibility.
All endpoints are mounted under /api/writeups/ via the main router.
"""
from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Query
from fastapi.responses import FileResponse, StreamingResponse
from starlette.responses import Response as StarletteResponse
from sqlalchemy.orm import Session
import logging
import shutil
import uuid
from typing import List, Optional
from pathlib import Path
from datetime import datetime, timezone

from app.database import get_db
from app.utils.auth import get_current_user, get_current_user_from_token_param
from app.models.user import User
from app.models import Writeup, Youth, WriteupStatus, DisciplinaryBoardOutcome
from app.schemas import WriteupResponse, MatchCompletedPDFRequest
from app.config import PDFS_DIR, TEMP_PDFS_DIR, ARCHIVED_PDFS_DIR, PROCESSING_PDFS_DIR
from app.utils.pdf_handler import PDFHandler
from app.utils.pdf_merger import merge_pdfs

logger = logging.getLogger(__name__)

router = APIRouter()


def _safe_path(base_dir: Path, filename: str) -> Path:
    """Resolve a filename against a base directory, blocking path traversal."""
    resolved = (base_dir / filename).resolve()
    if not resolved.is_relative_to(base_dir.resolve()):
        raise HTTPException(status_code=400, detail="Invalid filename")
    return resolved
PDFS_DIR.mkdir(parents=True, exist_ok=True)
TEMP_PDFS_DIR.mkdir(parents=True, exist_ok=True)
ARCHIVED_PDFS_DIR.mkdir(parents=True, exist_ok=True)
PROCESSING_PDFS_DIR.mkdir(parents=True, exist_ok=True)


# ============== PDF UPLOAD & PREVIEW ==============

@router.post("/upload-pdf")
async def upload_pdf(file: UploadFile = File(...), current_user: User = Depends(get_current_user)):
    """Upload and validate a PDF file."""
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    if file.content_type and file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Invalid content type. Only application/pdf is accepted.")

    # Sanitize filename — strip path components
    safe_filename = Path(file.filename).name
    temp_path = _safe_path(TEMP_PDFS_DIR, safe_filename)

    MAX_PDF_SIZE = 50 * 1024 * 1024
    contents = await file.read()
    if len(contents) > MAX_PDF_SIZE:
        raise HTTPException(status_code=413, detail="PDF file too large. Maximum size is 50 MB.")

    temp_path = str(temp_path)
    try:
        with open(temp_path, "wb") as buffer:
            buffer.write(contents)
    except Exception as e:
        logger.exception("Failed to save PDF")
        raise HTTPException(status_code=500, detail="Failed to save PDF")

    is_valid, error_msg, page_count = PDFHandler.validate_pdf(temp_path)
    if not is_valid:
        Path(temp_path).unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail=error_msg)

    return {
        "message": "PDF uploaded successfully",
        "filename": file.filename,
        "page_count": page_count,
        "status": "ready",
    }


@router.get("/preview/{temp_filename}")
async def get_pdf_preview(temp_filename: str, current_user: User = Depends(get_current_user_from_token_param)):
    """Serve a temporary PDF file for preview."""
    pdf_path = _safe_path(TEMP_PDFS_DIR, temp_filename)
    if not pdf_path.exists():
        raise HTTPException(status_code=404, detail="PDF not found")
    return FileResponse(path=pdf_path, media_type="application/pdf", filename=pdf_path.name)


# ============== SPLIT & SERVE ==============

@router.post("/split-pdf")
async def split_pdf(payload: dict, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Split a validated PDF into individual 2-page writeups."""
    pdf_filename = payload.get("pdf_filename")
    if not pdf_filename:
        raise HTTPException(status_code=400, detail="pdf_filename is required")

    temp_pdf_path = _safe_path(TEMP_PDFS_DIR, pdf_filename)
    if not temp_pdf_path.exists():
        raise HTTPException(status_code=404, detail="PDF not found in temporary storage")

    try:
        is_valid, error_msg, page_count = PDFHandler.validate_pdf(str(temp_pdf_path))
        if not is_valid:
            raise HTTPException(status_code=400, detail=f"Invalid PDF: {error_msg}")

        logger.info(f"PDF validated: {page_count} pages")

        base_name = temp_pdf_path.stem
        output_base_path = str(PDFS_DIR / f"{base_name}.pdf")

        logger.info(f"Splitting PDF: {temp_pdf_path} -> {output_base_path}")

        success, split_error, chunk_filenames = PDFHandler.split_pdf_two_pages(
            str(temp_pdf_path), output_base_path
        )
        if not success:
            raise HTTPException(status_code=500, detail=f"Failed to split PDF: {split_error}")

        logger.info(f"PDF split into {len(chunk_filenames)} chunks: {chunk_filenames}")

        created_writeup_ids = []
        for chunk_filename in chunk_filenames:
            new_writeup = Writeup(
                youth_id=None,
                offense_category_id=None,
                incident_date=datetime.now(timezone.utc),
                incident_location="",
                status=WriteupStatus.DRAFT,
                pdf_filename=chunk_filename,
            )
            db.add(new_writeup)
            db.flush()
            created_writeup_ids.append(new_writeup.id)

        db.commit()

        created_writeups = db.query(Writeup).filter(Writeup.id.in_(created_writeup_ids)).all()
        temp_pdf_path.unlink(missing_ok=True)

        return {
            "message": f"Successfully split PDF into {len(chunk_filenames)} writeup(s)",
            "writeup_count": len(chunk_filenames),
            "writeups": [WriteupResponse.model_validate(w) for w in created_writeups],
        }
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.exception("Error splitting PDF")
        raise HTTPException(status_code=500, detail="Error splitting PDF")


@router.get("/pdf/{writeup_id}")
async def get_writeup_pdf(writeup_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user_from_token_param)):
    """Serve the PDF file associated with a writeup."""
    writeup = db.query(Writeup).filter(Writeup.id == writeup_id, Writeup.is_deleted == False).first()  # noqa: E712
    if not writeup:
        raise HTTPException(status_code=404, detail="Writeup not found")
    if not writeup.pdf_filename:
        raise HTTPException(status_code=404, detail="No PDF associated with this writeup")
    pdf_path = _safe_path(PDFS_DIR, writeup.pdf_filename)
    if not pdf_path.exists():
        raise HTTPException(status_code=404, detail="PDF file not found")
    return FileResponse(
        path=pdf_path,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"inline; filename={writeup.pdf_filename}",
            "Cache-Control": "public, max-age=3600",
        },
    )


# ============== MERGE & BULK UPLOAD ==============

@router.get("/pending-board-review/merge-pdfs")
async def merge_pending_board_review_pdfs(
    start_date: Optional[str] = Query(None, description="Start date filter YYYY-MM-DD"),
    end_date: Optional[str] = Query(None, description="End date filter YYYY-MM-DD"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Merge all Pending_Board_Review writeup PDFs into one combined PDF, optionally filtered by incident date range."""
    try:
        query = db.query(Writeup).filter(
            Writeup.status == "Pending_Board_Review",
            Writeup.pdf_filename.isnot(None),
            Writeup.pdf_filename != "",
            Writeup.is_deleted == False,  # noqa: E712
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

        writeups = query.all()
        if not writeups:
            raise HTTPException(
                status_code=404,
                detail="No writeups with status 'Pending_Board_Review' found with PDFs",
            )

        writeups_with_youth = []
        for writeup in writeups:
            youth = db.query(Youth).filter(Youth.id == writeup.youth_id).first() if writeup.youth_id else None
            if youth:
                security_level = youth.security_level or "Other"
                youth_name = f"{youth.last_name}, {youth.first_name}"
            else:
                security_level = "Other"
                youth_name = "Unknown"
            writeups_with_youth.append(
                {
                    "writeup": writeup,
                    "security_level": security_level,
                    "youth_name": youth_name,
                    "sort_key": (
                        0 if security_level == "Hardware Secure" else (1 if security_level == "Staff Secure" else 2),
                        youth_name,
                        writeup.incident_date,
                        writeup.incident_time or "00:00",
                    ),
                }
            )
        writeups_with_youth.sort(key=lambda x: x["sort_key"])

        pdf_paths = [PDFS_DIR / item["writeup"].pdf_filename for item in writeups_with_youth if (PDFS_DIR / item["writeup"].pdf_filename).exists()]
        if not pdf_paths:
            raise HTTPException(status_code=404, detail="No PDF files found for pending board review writeups")

        merged_pdf = merge_pdfs(pdf_paths)
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"pending_board_review_combined_{timestamp}.pdf"

        return StreamingResponse(
            merged_pdf,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"},
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Error merging PDFs")
        raise HTTPException(status_code=500, detail="Error merging PDFs")


@router.get("/youth/{youth_id}/merge-pdfs")
async def merge_youth_writeup_pdfs(
    youth_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Merge all writeup PDFs for a specific youth into one combined PDF."""
    youth = db.query(Youth).filter(Youth.id == youth_id, Youth.is_deleted == False).first()  # noqa: E712
    if not youth:
        raise HTTPException(status_code=404, detail="Youth not found")

    writeups = (
        db.query(Writeup)
        .filter(
            Writeup.youth_id == youth_id,
            Writeup.pdf_filename.isnot(None),
            Writeup.pdf_filename != "",
            Writeup.is_deleted == False,  # noqa: E712
        )
        .order_by(Writeup.incident_date.asc())
        .all()
    )

    if not writeups:
        raise HTTPException(status_code=404, detail="No writeups with PDFs found for this youth")

    pdf_paths = [
        PDFS_DIR / w.pdf_filename
        for w in writeups
        if (PDFS_DIR / w.pdf_filename).exists()
    ]
    if not pdf_paths:
        raise HTTPException(status_code=404, detail="No PDF files found on disk for this youth's writeups")

    merged_pdf = merge_pdfs(pdf_paths)
    safe_name = f"{youth.last_name}_{youth.first_name}".replace(" ", "_")
    filename = f"{safe_name}_writeups_combined.pdf"

    return StreamingResponse(
        merged_pdf,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/upload-completed-pdfs")
async def upload_completed_pdfs(files: List[UploadFile] = File(...), current_user: User = Depends(get_current_user)):
    """Upload completed/dboarded PDFs, split into 2-page chunks, store in processing folder."""
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")

    MAX_PDF_SIZE = 50 * 1024 * 1024  # 50 MB
    all_chunks = []
    skipped_files = []

    for file in files:
        if not file.filename or not file.filename.lower().endswith(".pdf"):
            skipped_files.append({"filename": file.filename or "unknown", "reason": "Not a PDF file"})
            continue

        # Save to temp first
        safe_name = f"{uuid.uuid4().hex[:8]}_{Path(file.filename).name}"
        temp_path = TEMP_PDFS_DIR / safe_name
        try:
            contents = await file.read()
            if len(contents) > MAX_PDF_SIZE:
                skipped_files.append({"filename": file.filename, "reason": "File exceeds 50 MB limit"})
                continue
            with open(temp_path, "wb") as buffer:
                buffer.write(contents)

            is_valid, error_msg, page_count = PDFHandler.validate_pdf_basic(str(temp_path))
            if not is_valid:
                skipped_files.append({"filename": file.filename, "reason": error_msg})
                temp_path.unlink(missing_ok=True)
                continue

            if page_count >= 2:
                # Split into 2-page chunks in processing dir
                batch_id = uuid.uuid4().hex[:8]
                output_base = str(PROCESSING_PDFS_DIR / f"{batch_id}_{Path(file.filename).stem}.pdf")
                success_split, split_error, chunk_filenames = PDFHandler.split_pdf_two_pages(
                    str(temp_path), output_base
                )
                if success_split:
                    for chunk in chunk_filenames:
                        chunk_path = PROCESSING_PDFS_DIR / chunk
                        if chunk_path.exists():
                            all_chunks.append({
                                "filename": chunk,
                                "original_file": file.filename,
                                "page_count": min(2, page_count),
                            })
                else:
                    skipped_files.append({"filename": file.filename, "reason": f"Split failed: {split_error}"})
                temp_path.unlink(missing_ok=True)
            else:
                # Single page — move directly to processing
                processing_name = f"{uuid.uuid4().hex[:8]}_{Path(file.filename).name}"
                shutil.move(str(temp_path), str(PROCESSING_PDFS_DIR / processing_name))
                all_chunks.append({
                    "filename": processing_name,
                    "original_file": file.filename,
                    "page_count": 1,
                })
        except Exception as e:
            logger.exception(f"Error processing file {file.filename}")
            skipped_files.append({"filename": file.filename, "reason": "Failed to process file"})
            temp_path.unlink(missing_ok=True)

    if not all_chunks:
        detail = "No valid PDF files uploaded"
        if skipped_files:
            detail += ". Rejected: " + "; ".join(f"{s['filename']} ({s['reason']})" for s in skipped_files)
        raise HTTPException(status_code=400, detail=detail)

    return {
        "message": f"Successfully processed into {len(all_chunks)} chunk(s)",
        "chunks": all_chunks,
        "skipped": skipped_files,
    }


@router.get("/processing-files")
async def list_processing_files(current_user: User = Depends(get_current_user)):
    """List all PDF files in the processing folder."""
    from PyPDF2 import PdfReader
    files = []
    for f in sorted(PROCESSING_PDFS_DIR.glob("*.pdf")):
        try:
            reader = PdfReader(str(f))
            page_count = len(reader.pages)
        except Exception:
            page_count = 0
        files.append({"filename": f.name, "page_count": page_count})
    return {"files": files}


@router.get("/processing-preview/{filename:path}")
async def get_processing_preview(filename: str, current_user: User = Depends(get_current_user_from_token_param)):
    """Serve a PDF from the processing folder for inline preview."""
    pdf_path = _safe_path(PROCESSING_PDFS_DIR, filename)
    if not pdf_path.exists():
        raise HTTPException(status_code=404, detail="PDF not found")
    return StarletteResponse(
        content=pdf_path.read_bytes(),
        media_type="application/pdf",
        headers={"Content-Disposition": "inline"},
    )


@router.delete("/processing-files/{filename:path}")
async def delete_processing_file(filename: str, current_user: User = Depends(get_current_user)):
    """Delete a PDF from the processing folder."""
    pdf_path = _safe_path(PROCESSING_PDFS_DIR, filename)
    if not pdf_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    pdf_path.unlink()
    return {"message": f"Deleted {filename}"}


@router.post("/processing-files/{filename:path}/archive")
async def archive_processing_file(filename: str, current_user: User = Depends(get_current_user)):
    """Move a processing PDF to the archived folder instead of deleting it."""
    pdf_path = _safe_path(PROCESSING_PDFS_DIR, filename)
    if not pdf_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    archived_name = f"archived_processing_{timestamp}_{filename}"
    archived_path = ARCHIVED_PDFS_DIR / archived_name
    shutil.move(str(pdf_path), str(archived_path))
    logger.info(f"Archived processing PDF: {filename} → archived_pdfs/{archived_name}")
    return {"message": f"Archived {filename}", "archived_name": archived_name}


@router.post("/match-completed-pdf/{writeup_id}")
async def match_completed_pdf(writeup_id: int, payload: MatchCompletedPDFRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Match a processing-folder PDF to a writeup, set board outcome, status → CLOSED."""
    proc_filename = payload.temp_filename
    _safe_path(PROCESSING_PDFS_DIR, proc_filename)  # validate early

    writeup = db.query(Writeup).filter(Writeup.id == writeup_id, Writeup.is_deleted == False).first()  # noqa: E712
    if not writeup:
        raise HTTPException(status_code=404, detail="Writeup not found")

    # Guard against race — warn if writeup was already closed
    if writeup.status == WriteupStatus.CLOSED:
        raise HTTPException(
            status_code=409,
            detail="Writeup is already closed",
        )

    # Validate board_outcome_id if provided
    if payload.board_outcome_id:
        outcome = db.query(DisciplinaryBoardOutcome).filter(DisciplinaryBoardOutcome.id == payload.board_outcome_id).first()
        if not outcome:
            raise HTTPException(status_code=400, detail="Invalid board outcome ID")

    proc_path = PROCESSING_PDFS_DIR / proc_filename
    if not proc_path.exists():
        # Fallback: also check temp_pdfs for backwards compatibility
        proc_path = TEMP_PDFS_DIR / proc_filename
        if not proc_path.exists():
            raise HTTPException(status_code=404, detail="PDF file not found in processing folder")

    try:
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        youth_name = ""
        if writeup.youth_id:
            youth = db.query(Youth).filter(Youth.id == writeup.youth_id).first()
            if youth:
                youth_name = f"{youth.last_name}_{youth.first_name}_"
        new_filename = f"completed_{youth_name}{writeup.id}_{timestamp}.pdf"
        final_path = PDFS_DIR / new_filename

        # Archive old PDF instead of deleting
        if writeup.pdf_filename:
            old_pdf_path = PDFS_DIR / writeup.pdf_filename
            if old_pdf_path.exists():
                archived_name = f"archived_{writeup.pdf_filename}"
                archived_path = ARCHIVED_PDFS_DIR / archived_name
                shutil.move(str(old_pdf_path), str(archived_path))
                logger.info(f"Archived old PDF: {writeup.pdf_filename} → archived_pdfs/{archived_name}")

        shutil.move(str(proc_path), str(final_path))

        writeup.pdf_filename = new_filename
        # Set status — use payload status if provided, default to CLOSED
        if payload.status:
            try:
                writeup.status = WriteupStatus(payload.status)
            except ValueError:
                raise HTTPException(status_code=400, detail=f"Invalid status: {payload.status}")
        else:
            writeup.status = WriteupStatus.CLOSED
        writeup.board_hearing_conducted = True
        writeup.date_modified = datetime.now(timezone.utc)

        if payload.board_outcome_id:
            writeup.board_outcome_id = payload.board_outcome_id
        if payload.board_notes is not None:
            writeup.board_notes = payload.board_notes

        db.commit()
        db.refresh(writeup)

        return {
            "message": "Completed PDF matched successfully",
            "writeup_id": writeup.id,
            "new_filename": new_filename,
            "status": writeup.status,
        }
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.exception("Error matching PDF")
        raise HTTPException(status_code=500, detail="Error matching PDF")
