# TODO 01 — Dead Code & Dependency Cleanup

## Status: NOT STARTED

## Goal
Remove dead files, unused imports, unused dependencies, and bare `print()` statements.

---

## Tasks

### 1.1 Delete Dead Files
- [ ] Delete `app/models_old.py` (255 lines — duplicate of modular models)
- [ ] Delete `app/schemas_old.py` (396 lines — duplicate of modular schemas)

### 1.2 Remove Unused Dependencies from `requirements.txt`
- [ ] Remove `pydantic-settings` — never imported
- [ ] Remove `pillow` — never imported
- [ ] Remove `pdf2image` — never imported
- [ ] Remove `xlrd` — never imported (openpyxl handles .xlsx)
- [ ] Remove `bcrypt` — `pwd_context` is created but `verify()` is never called (auth is a no-op)
- [ ] Pin all dependencies to exact versions (run `pip freeze` to get current versions)

### 1.3 Remove Unused Imports
- [ ] `app/routes/approved_visitors.py` — remove unused `JSW` import
- [ ] Scan for any other unused imports

### 1.4 Replace `print()` with `logging`
- [ ] Set up a logger in `app/__init__.py` or a `app/logging_config.py`
- [ ] Replace all 18+ `print()` calls across:
  - `app/routes/writeups.py` (4 prints)
  - `app/routes/room_assignments.py` (2 prints)
  - `app/routes/visitations.py` (1 print + traceback)
  - `app/utils/pdf_handler.py` (11 prints)
- [ ] Replace `traceback.print_exc()` → `logger.exception()`

---

## Expected Outcome
- ~651 lines of dead code removed
- 4 unused packages removed from requirements
- All stdout noise replaced with structured logging
