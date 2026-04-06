"""
Audit log helper — records entity changes to the audit_log table.
"""
import json
from datetime import date, datetime
from typing import Any

from sqlalchemy.orm import Session

from app.models.audit_log import AuditLog


class _AuditEncoder(json.JSONEncoder):
    """JSON encoder that handles datetime/date objects."""
    def default(self, o: Any) -> Any:
        if isinstance(o, datetime):
            return o.isoformat()
        if isinstance(o, date):
            return o.isoformat()
        return super().default(o)


def log_action(
    db: Session,
    *,
    entity_type: str,
    entity_id: int,
    action: str,
    user_id: int | None = None,
    username: str | None = None,
    changes: dict[str, Any] | None = None,
) -> None:
    """Create an audit log entry."""
    entry = AuditLog(
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        user_id=user_id,
        username=username,
        changes=json.dumps(changes, cls=_AuditEncoder) if changes else None,
    )
    db.add(entry)
    # Don't commit — let the caller's transaction handle it.


def diff_changes(old: dict[str, Any], new: dict[str, Any]) -> dict[str, Any]:
    """Return a dict of {field: {old: ..., new: ...}} for changed fields."""
    changes = {}
    for key in new:
        old_val = old.get(key)
        new_val = new[key]
        if old_val != new_val:
            changes[key] = {"old": old_val, "new": new_val}
    return changes
