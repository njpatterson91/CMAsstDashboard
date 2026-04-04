"""
Folder Snapshot routes – save / list / get / delete file-path tree snapshots for youth.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.folder_snapshot import FolderSnapshot
from app.models.youth import Youth
from app.schemas.folder_snapshot import (
    FolderSnapshotCreate,
    FolderSnapshotResponse,
    FolderSnapshotSummary,
)

router = APIRouter()


@router.post("/", response_model=FolderSnapshotResponse, status_code=201)
def create_folder_snapshot(payload: FolderSnapshotCreate, db: Session = Depends(get_db)):
    """Save a parsed file-path tree snapshot for a youth."""
    youth = db.query(Youth).filter(Youth.id == payload.youth_id, Youth.is_deleted == False).first()  # noqa: E712
    if not youth:
        raise HTTPException(status_code=404, detail="Youth not found")

    snapshot = FolderSnapshot(
        youth_id=payload.youth_id,
        label=payload.label,
        raw_paths=payload.raw_paths,
        tree_json=payload.tree_json,
    )
    db.add(snapshot)
    db.commit()
    db.refresh(snapshot)
    return snapshot


@router.get("/youth/{youth_id}", response_model=list[FolderSnapshotSummary])
def list_folder_snapshots(youth_id: int, db: Session = Depends(get_db)):
    """List all folder snapshots for a specific youth (lightweight – no tree data)."""
    snapshots = (
        db.query(FolderSnapshot)
        .filter(FolderSnapshot.youth_id == youth_id)
        .order_by(FolderSnapshot.date_created.desc())
        .all()
    )
    results = []
    for s in snapshots:
        path_count = len([line for line in s.raw_paths.split("\n") if line.strip()])
        results.append(
            FolderSnapshotSummary(
                id=s.id,
                youth_id=s.youth_id,
                label=s.label,
                date_created=s.date_created,
                path_count=path_count,
            )
        )
    return results


@router.get("/{snapshot_id}", response_model=FolderSnapshotResponse)
def get_folder_snapshot(snapshot_id: int, db: Session = Depends(get_db)):
    """Get a single folder snapshot by ID (includes full tree data)."""
    snapshot = db.query(FolderSnapshot).filter(FolderSnapshot.id == snapshot_id).first()
    if not snapshot:
        raise HTTPException(status_code=404, detail="Folder snapshot not found")
    return snapshot


@router.delete("/{snapshot_id}", status_code=204)
def delete_folder_snapshot(snapshot_id: int, db: Session = Depends(get_db)):
    """Delete a folder snapshot."""
    snapshot = db.query(FolderSnapshot).filter(FolderSnapshot.id == snapshot_id).first()
    if not snapshot:
        raise HTTPException(status_code=404, detail="Folder snapshot not found")
    db.delete(snapshot)
    db.commit()
    return None
