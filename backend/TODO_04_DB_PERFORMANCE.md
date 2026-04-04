# TODO 04 — Database Performance

## Status: NOT STARTED

## Goal
Fix N+1 queries, add missing indexes, and add pagination to list endpoints.

---

## Tasks

### 4.1 Add Database Indexes
Create an Alembic migration adding indexes to frequently queried columns:
- [ ] `writeups.youth_id`, `writeups.status`, `writeups.incident_date`, `writeups.offense_category_id`
- [ ] `visitations.youth_id`, `visitations.visit_date`
- [ ] `approved_visitors.youth_id`, `approved_visitors.status`
- [ ] `notes.status`, `notes.assigned_to_youth_id`, `notes.category`, `notes.start_date`
- [ ] `sirs.youth_id`, `sirs.status`
- [ ] `room_assignments.youth_id`, `room_assignments.status`
- [ ] `phase_records.youth_id`

### 4.2 Fix N+1 Query Patterns
- [ ] Pending dboard endpoint — use `joinedload(Writeup.youth)` + `joinedload(Writeup.offense_category)` instead of per-row queries
- [ ] Case manager report endpoint — single query with joins instead of loop queries
- [ ] Case manager PDF generator — same fix
- [ ] Youth profile endpoint — use `joinedload` for related data instead of 5 separate queries
- [ ] Commissary report PDF — batch youth queries
- [ ] Dorm occupancy detail — batch room/youth queries instead of per-room loops

### 4.3 Add Pagination
- [ ] Create `app/schemas/pagination.py` with `PaginationParams` (skip/limit with defaults)
- [ ] Add pagination to all list endpoints:
  - `GET /api/writeups/`
  - `GET /api/visitations/`
  - `GET /api/notes/`
  - `GET /api/youth/`
  - `GET /api/staff/`
  - `GET /api/phase-timeline/records`
  - etc.
- [ ] Return pagination metadata in response (total count, page, per_page)

### 4.4 Fix `datetime.utcnow` Deprecation
- [ ] Replace all `default=datetime.utcnow` in models with `server_default=func.now()`
- [ ] Standardize on UTC everywhere — remove `datetime.now()` usage in routes

---

## Expected Outcome
- Query performance improved 10-100× on report endpoints
- List endpoints won't return unbounded result sets
- Datetime handling consistent and future-proof
