"""
Youth Service - Business logic for youth operations
"""
import uuid
from collections import defaultdict
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, UploadFile
from sqlalchemy.orm import Session, joinedload

from app.config import PHOTOS_DIR
from app.models import (
    JSW,
    Note,
    Youth,
    PhaseRecord,
    RoomAssignment,
    SIR,
    Staff,
    Visitation,
    Writeup,
)
from app.schemas import YouthCreate, YouthUpdate
from app.services.base import CRUDBase

# Allowed image content‑type prefixes
_ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}


class YouthService(CRUDBase[Youth, YouthCreate, YouthUpdate]):
    model = Youth

    # ------------------------------------------------------------------
    # List (with dismissed filter + pagination)
    # ------------------------------------------------------------------
    @classmethod
    def list_youth(
        cls,
        db: Session,
        *,
        include_dismissed: bool = False,
        skip: int = 0,
        limit: int = 200,
    ) -> List[Youth]:
        query = db.query(Youth).filter(Youth.is_deleted == False)  # noqa: E712
        if not include_dismissed:
            query = query.filter(Youth.status == 0)
        return query.order_by(Youth.last_name).offset(skip).limit(limit).all()

    # ------------------------------------------------------------------
    # Create / Update / Delete (thin wrappers around CRUDBase)
    # ------------------------------------------------------------------
    @classmethod
    def create_youth(cls, db: Session, data: YouthCreate) -> Youth:
        if data.jsw_id and not db.query(JSW).filter(JSW.id == data.jsw_id, JSW.is_deleted == False).first():  # noqa: E712
            raise HTTPException(status_code=400, detail="JSW not found")
        if data.case_manager_id and not db.query(Staff).filter(Staff.id == data.case_manager_id, Staff.is_deleted == False).first():  # noqa: E712
            raise HTTPException(status_code=400, detail="Case manager not found")
        if data.therapist_id and not db.query(Staff).filter(Staff.id == data.therapist_id, Staff.is_deleted == False).first():  # noqa: E712
            raise HTTPException(status_code=400, detail="Therapist not found")
        return cls.create(db, data)

    @classmethod
    def update_youth(cls, db: Session, youth_id: int, data: YouthUpdate) -> Youth:
        return cls.update(db, youth_id, data)

    @classmethod
    def delete_youth(cls, db: Session, youth_id: int) -> None:
        cls.delete(db, youth_id)

    # ------------------------------------------------------------------
    # Photo upload
    # ------------------------------------------------------------------
    @classmethod
    async def upload_photo(cls, db: Session, youth_id: int, file: UploadFile) -> Dict[str, Any]:
        youth = cls.get_or_404(db, youth_id, label="Youth")

        if file.content_type not in _ALLOWED_IMAGE_TYPES:
            raise HTTPException(status_code=400, detail="File must be an image (JPEG, PNG, GIF, or WebP)")

        ext = file.filename.rsplit(".", 1)[-1] if file.filename and "." in file.filename else "jpg"
        filename = f"youth_{youth_id}_{uuid.uuid4().hex[:8]}.{ext}"
        filepath = PHOTOS_DIR / filename

        contents = await file.read()
        filepath.write_bytes(contents)

        youth.photo_path = f"/photos/{filename}"
        db.commit()
        db.refresh(youth)
        return {"photo_path": youth.photo_path}

    # ------------------------------------------------------------------
    # Phase records for a youth
    # ------------------------------------------------------------------
    @classmethod
    def get_phase_records(cls, db: Session, youth_id: int) -> List[Dict[str, Any]]:
        cls.get_or_404(db, youth_id, label="Youth")
        records = (
            db.query(PhaseRecord)
            .filter(PhaseRecord.youth_id == youth_id)
            .order_by(PhaseRecord.week_start.asc())
            .all()
        )
        return [
            {
                "id": r.id,
                "youth_id": r.youth_id,
                "phase": r.phase,
                "week_start": r.week_start.isoformat() if r.week_start else None,
                "week_end": r.week_end.isoformat() if r.week_end else None,
                "points_received": r.points_received,
                "points_lost": r.points_lost,
                "points_possible": r.points_possible,
                "percent": r.percent,
                "date_off_red": r.date_off_red.isoformat() if r.date_off_red else None,
                "security_type": r.security_type,
                "running_received": r.running_received,
                "running_lost": r.running_lost,
                "upload_batch_id": r.upload_batch_id,
                "date_created": r.date_created.isoformat() if r.date_created else None,
            }
            for r in records
        ]

    # ------------------------------------------------------------------
    # Comprehensive profile
    # ------------------------------------------------------------------
    @classmethod
    def get_profile(cls, db: Session, youth_id: int) -> Dict[str, Any]:
        youth = cls.get_or_404(db, youth_id, label="Youth")

        writeups = (
            db.query(Writeup)
            .filter(Writeup.youth_id == youth_id, Writeup.is_deleted == False)  # noqa: E712
            .order_by(Writeup.incident_date.desc())
            .all()
        )
        visitations = (
            db.query(Visitation)
            .filter(Visitation.youth_id == youth_id, Visitation.is_deleted == False)  # noqa: E712
            .order_by(Visitation.visit_date.desc())
            .all()
        )
        sirs = (
            db.query(SIR)
            .options(joinedload(SIR.offense_category))
            .filter(SIR.youth_id == youth_id, SIR.is_deleted == False)  # noqa: E712
            .order_by(SIR.date_created.desc())
            .all()
        )
        phase_records = (
            db.query(PhaseRecord)
            .filter(PhaseRecord.youth_id == youth_id)
            .order_by(PhaseRecord.week_start.desc())
            .all()
        )
        note_count = (
            db.query(Note)
            .filter(
                Note.entity_type == "youth",
                Note.entity_id == youth_id,
                Note.is_deleted == False,  # noqa: E712
            )
            .count()
        )

        def _named_staff(s: Optional[Staff]) -> Optional[Dict[str, Any]]:
            if not s:
                return None
            return {"name": f"{s.first_name} {s.last_name}"}

        def _named_jsw(j: Optional[JSW]) -> Optional[Dict[str, Any]]:
            if not j:
                return None
            return {"name": f"{j.first_name} {j.last_name}", "phone": j.phone}

        return {
            "youth": {
                "id": youth.id,
                "first_name": youth.first_name,
                "last_name": youth.last_name,
                "date_of_birth": youth.date_of_birth.isoformat() if youth.date_of_birth else None,
                "date_of_arrival": youth.date_of_arrival.isoformat() if youth.date_of_arrival else None,
                "security_level": youth.security_level,
                "status": youth.status,
                "phase": youth.phase,
                "phase_freeze": youth.phase_freeze,
                "photo_path": youth.photo_path,
            },
            "staff": {
                "case_manager": _named_staff(youth.case_manager),
                "therapist": _named_staff(youth.therapist),
                "jsw": _named_jsw(youth.jsw),
            },
            "statistics": {
                "total_writeups": len(writeups),
                "total_sirs": len(sirs),
                "total_visitations": len(visitations),
                "total_phase_records": len(phase_records),
                "total_notes": note_count,
            },
            "recent_writeups": [
                {
                    "id": w.id,
                    "incident_date": w.incident_date.isoformat() if w.incident_date else None,
                    "incident_location": w.incident_location,
                    "incident_description": w.incident_description,
                    "status": w.status,
                    "date_created": w.date_created.isoformat() if w.date_created else None,
                }
                for w in writeups[:10]
            ],
            "recent_sirs": [
                {
                    "id": s.id,
                    "title": s.title,
                    "description": s.description,
                    "offense_category_name": s.offense_category.category_name if s.offense_category else None,
                    "date_created": s.date_created.isoformat() if s.date_created else None,
                    "status": s.status,
                }
                for s in sirs[:10]
            ],
            "recent_visitations": [
                {
                    "id": v.id,
                    "visitor_name": v.visitor_name,
                    "visit_date": v.visit_date.isoformat() if v.visit_date else None,
                    "duration_minutes": v.duration_minutes,
                    "notes": v.notes,
                }
                for v in visitations[:10]
            ],
            "recent_phase_records": [
                {
                    "id": r.id,
                    "phase": r.phase,
                    "week_start": r.week_start.isoformat() if r.week_start else None,
                    "week_end": r.week_end.isoformat() if r.week_end else None,
                    "points_received": r.points_received,
                    "points_possible": r.points_possible,
                    "percent": r.percent,
                    "date_off_red": r.date_off_red.isoformat() if r.date_off_red else None,
                }
                for r in phase_records[:10]
            ],
        }

    # ------------------------------------------------------------------
    # Weekly writeup points (grouped by phase‑week Mon‑Sun)
    # ------------------------------------------------------------------
    @classmethod
    def get_weekly_points(cls, db: Session, youth_id: int) -> Dict[str, Any]:
        cls.get_or_404(db, youth_id, label="Youth")

        writeups = (
            db.query(Writeup)
            .filter(Writeup.youth_id == youth_id, Writeup.is_deleted == False)  # noqa: E712
            .order_by(Writeup.incident_date)
            .all()
        )

        weeks: Dict[str, Dict[str, Any]] = defaultdict(lambda: {"points": 0, "count": 0, "writeups": []})
        for w in writeups:
            if not w.incident_date:
                continue
            # Find Monday of the incident week
            dt = w.incident_date if isinstance(w.incident_date, datetime) else datetime.combine(w.incident_date, datetime.min.time())
            monday = (dt - timedelta(days=dt.weekday())).date()
            key = monday.isoformat()
            points = w.offense_category.points if w.offense_category else 0
            weeks[key]["points"] += points
            weeks[key]["count"] += 1
            weeks[key]["writeups"].append(
                {
                    "id": w.id,
                    "incident_date": w.incident_date.isoformat() if w.incident_date else None,
                    "status": w.status,
                    "points": points,
                }
            )

        return {"youth_id": youth_id, "weeks": dict(weeks)}

    # ------------------------------------------------------------------
    # Search
    # ------------------------------------------------------------------
    @classmethod
    def search(cls, db: Session, query: str) -> List[Youth]:
        """Search youth by first or last name"""
        search_pattern = f"%{query}%"
        return (
            db.query(Youth)
            .filter(
                Youth.is_deleted == False,  # noqa: E712
                (Youth.first_name.ilike(search_pattern))
                | (Youth.last_name.ilike(search_pattern))
            )
            .all()
        )


def _staff_summary(staff: Optional[Staff]) -> Optional[Dict[str, Any]]:
    if not staff:
        return None
    return {"id": staff.id, "first_name": staff.first_name, "last_name": staff.last_name}
