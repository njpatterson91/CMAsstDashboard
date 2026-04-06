# TODO 05 — Error Handling & Validation

## Status: NOT STARTED

## Goal
Standardize error handling, add input validation, and fix inconsistent
exception patterns.

---

## Tasks

### 5.1 Create Standard Error Handler
- [ ] Create `app/utils/exceptions.py` with custom exception classes:
  - `NotFoundError(entity, id)`
  - `ValidationError(field, message)`
  - `ConflictError(message)`
- [ ] Register FastAPI exception handlers in `main.py` for consistent JSON error responses
- [ ] Standardize HTTP error response format: `{"detail": "message", "code": "ERROR_CODE"}`

### 5.2 Fix Inconsistent Error Patterns
- [ ] `admin.py` — return proper HTTP 500 on failure instead of 200 with `{"status": "error"}`
- [ ] `writeups.py split_pdf` — use structured error response instead of generic catch-all
- [ ] `writeups.py update_writeup` — log PDF rename failures instead of silent swallow
- [ ] `visitations.py export` — use logger instead of `traceback.print_exc()`
- [ ] `commissary_report_pdf.py` — replace bare `except:` with specific exception types

### 5.3 Add Input Validation
- [ ] Add file size limits to PDF upload endpoints (e.g., 50MB max)
- [ ] Add file size limits to photo upload (e.g., 10MB max)
- [ ] Validate `incident_time` format in writeup schemas (regex for HH:MM)
- [ ] Validate dorm names against enum in room assignment schemas
- [ ] Validate status transitions (e.g., can't go from Closed → Draft)

### 5.4 Pydantic V2 Consistency
- [ ] Replace all `class Config: from_attributes = True` → `model_config = ConfigDict(from_attributes=True)`
- [ ] Replace all `.from_orm()` calls → `.model_validate()`
- [ ] Make all schemas use Pydantic V2 patterns consistently

---

## Expected Outcome
- All errors return consistent, parseable JSON
- Invalid inputs rejected at the API boundary
- No silent failure swallowing
