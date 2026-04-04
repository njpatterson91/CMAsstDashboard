# TODO 03 — CRUD Base & Route Deduplication

## Status: NOT STARTED

## Goal
Extract the repeated CRUD boilerplate into a reusable base so each route file
only contains entity-specific logic.

---

## Tasks

### 3.1 Create `app/services/base.py` — Generic CRUD Service
- [ ] Create `CRUDBase[ModelType, CreateSchemaType, UpdateSchemaType]` class with:
  - `get(db, id) -> model | None`
  - `get_or_404(db, id) -> model` (raises HTTPException)
  - `list(db, skip, limit, filters) -> list[model]`
  - `create(db, schema) -> model`
  - `update(db, id, schema) -> model`
  - `delete(db, id) -> None`
- [ ] Include optional `order_by` parameter

### 3.2 Create Per-Entity Services
Build thin service classes that extend `CRUDBase` with entity-specific logic:
- [ ] `app/services/youth_service.py` — photo handling, profile aggregation, FK validation
- [ ] `app/services/writeup_service.py` — PDF handling, status transitions, report generation
- [ ] `app/services/staff_service.py`
- [ ] `app/services/note_service.py` — complete/reopen state machine
- [ ] `app/services/visitation_service.py`
- [ ] `app/services/approved_visitor_service.py` — approve/reject flow
- [ ] `app/services/sir_service.py`
- [ ] `app/services/room_assignment_service.py` — deactivation, occupancy calculation
- [ ] `app/services/phase_timeline_service.py` — Excel parsing, running totals

### 3.3 Refactor Routes to Use Services
- [ ] Routes become thin controller layers: parse request → call service → return response
- [ ] Move all `db.query(...)` calls out of route handlers
- [ ] Routes should only handle HTTP concerns (status codes, headers, file responses)

---

## Expected Outcome
- ~200 lines of duplicated CRUD boilerplate eliminated
- Business logic testable independently of HTTP layer
- Routes reduced to ~30-50% of current line counts
