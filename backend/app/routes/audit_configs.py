"""
Audit Config routes – CRUD for audit configurations + run audit against a snapshot.
"""
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.audit_config import AuditConfig
from app.models.folder_snapshot import FolderSnapshot
from app.models.youth import Youth
from app.schemas.audit_config import (
    AuditConfigCreate,
    AuditConfigUpdate,
    AuditConfigResponse,
    AuditConfigSummary,
    AuditRule,
    AuditRunRequest,
    AuditRunResponse,
)
from app.utils.audit_engine import run_audit

router = APIRouter()


def _config_to_response(config: AuditConfig) -> AuditConfigResponse:
    rules = [AuditRule(**r) for r in json.loads(config.rules_json)]
    return AuditConfigResponse(
        id=config.id,
        name=config.name,
        description=config.description,
        rules=rules,
        date_created=config.date_created,
        date_modified=config.date_modified,
    )


@router.post("/", response_model=AuditConfigResponse, status_code=201)
def create_audit_config(payload: AuditConfigCreate, db: Session = Depends(get_db)):
    """Create a new audit configuration."""
    existing = db.query(AuditConfig).filter(AuditConfig.name == payload.name).first()
    if existing:
        raise HTTPException(status_code=409, detail="Config with this name already exists")

    config = AuditConfig(
        name=payload.name,
        description=payload.description,
        rules_json=json.dumps([r.model_dump() for r in payload.rules]),
    )
    db.add(config)
    db.commit()
    db.refresh(config)
    return _config_to_response(config)


@router.get("/", response_model=list[AuditConfigSummary])
def list_audit_configs(db: Session = Depends(get_db)):
    """List all audit configurations (lightweight)."""
    configs = db.query(AuditConfig).order_by(AuditConfig.name).all()
    results = []
    for c in configs:
        rules = json.loads(c.rules_json)
        results.append(AuditConfigSummary(
            id=c.id,
            name=c.name,
            description=c.description,
            rule_count=len(rules),
            date_modified=c.date_modified,
        ))
    return results


@router.get("/{config_id}", response_model=AuditConfigResponse)
def get_audit_config(config_id: int, db: Session = Depends(get_db)):
    """Get a single audit configuration with all rules."""
    config = db.query(AuditConfig).filter(AuditConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Audit config not found")
    return _config_to_response(config)


@router.put("/{config_id}", response_model=AuditConfigResponse)
def update_audit_config(config_id: int, payload: AuditConfigUpdate, db: Session = Depends(get_db)):
    """Update an audit configuration."""
    config = db.query(AuditConfig).filter(AuditConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Audit config not found")

    if payload.name is not None:
        dup = db.query(AuditConfig).filter(AuditConfig.name == payload.name, AuditConfig.id != config_id).first()
        if dup:
            raise HTTPException(status_code=409, detail="Another config with this name already exists")
        config.name = payload.name
    if payload.description is not None:
        config.description = payload.description
    if payload.rules is not None:
        config.rules_json = json.dumps([r.model_dump() for r in payload.rules])

    db.commit()
    db.refresh(config)
    return _config_to_response(config)


@router.delete("/{config_id}", status_code=204)
def delete_audit_config(config_id: int, db: Session = Depends(get_db)):
    """Delete an audit configuration."""
    config = db.query(AuditConfig).filter(AuditConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Audit config not found")
    db.delete(config)
    db.commit()
    return None


@router.post("/run", response_model=AuditRunResponse)
def run_audit_check(payload: AuditRunRequest, db: Session = Depends(get_db)):
    """Run an audit config against a youth's folder snapshot."""
    config = db.query(AuditConfig).filter(AuditConfig.id == payload.config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="Audit config not found")

    snapshot = db.query(FolderSnapshot).filter(FolderSnapshot.id == payload.snapshot_id).first()
    if not snapshot:
        raise HTTPException(status_code=404, detail="Folder snapshot not found")

    youth = db.query(Youth).filter(Youth.id == snapshot.youth_id, Youth.is_deleted == False).first()  # noqa: E712
    if not youth:
        raise HTTPException(status_code=404, detail="Youth not found")

    rules = [AuditRule(**r) for r in json.loads(config.rules_json)]
    results = run_audit(rules, snapshot.tree_json, youth.first_name, youth.last_name)

    passed = sum(1 for r in results if r.passed)
    return AuditRunResponse(
        youth_name=f"{youth.first_name} {youth.last_name}",
        config_name=config.name,
        snapshot_label=snapshot.label or f"Snapshot #{snapshot.id}",
        total_rules=len(results),
        passed=passed,
        failed=len(results) - passed,
        results=results,
    )
