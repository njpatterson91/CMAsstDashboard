# Notes Feature Overhaul

## Overview

The notes system was overhauled from two disconnected subsystems (planner `notes` table + `youth_notes` table) into a **single, unified, first-class feature** with polymorphic entity linking, domain-aligned categories, and shared frontend components.

---

## Key Design Decisions

| Decision | Choice |
|----------|--------|
| Architecture | Unified single `notes` table (merged `youth_notes` into `notes`) |
| Author FK | `created_by_user_id → users.id` (set server-side from JWT; was `created_by_id → staff.id`) |
| Entity linking | Polymorphic `entity_type` + `entity_id` columns (replaces `assigned_to_youth_id`, `assigned_to_staff_id`) |
| Categories | 9 domain-aligned values: `general`, `case_note`, `incident`, `follow_up`, `medical`, `behavioral`, `task`, `meeting`, `quick_note` |
| Removed features | Recurrence (6 columns), reminders (3 columns), `is_completed` (replaced by `status`) |

---

## Database Schema

### `notes` table (after migration)

| Column | Type | Notes |
|--------|------|-------|
| `id` | Integer PK | |
| `title` | String(200) | |
| `content` | Text | Max 10,000 chars (validated in schema) |
| `start_date` | DateTime(tz) | |
| `end_date` | DateTime(tz) | Nullable |
| `all_day` | Boolean | Default `False` |
| `category` | String(50) | `NoteCategory` enum; default `general` |
| `priority` | String(20) | `NotePriority` enum; default `medium` |
| `status` | String(20) | `NoteStatus` enum; default `active` |
| `entity_type` | String(50) | Nullable — e.g. `"youth"`, `"staff"` |
| `entity_id` | Integer | Nullable — FK target row id |
| `is_pinned` | Boolean | Default `False` |
| `created_by_user_id` | Integer FK → `users.id` | `ON DELETE SET NULL` |
| `date_created` | DateTime(tz) | Auto-set |
| `date_modified` | DateTime(tz) | Auto-updated |

**Composite index:** `ix_notes_entity` on `(entity_type, entity_id)`

### Removed

- `youth_notes` table (data migrated into `notes` with `entity_type='youth'`)
- Columns: `is_recurring`, `recurrence_pattern`, `recurrence_interval`, `recurrence_end_date`, `recurrence_days_of_week`, `has_reminder`, `reminder_minutes_before`, `reminder_sent`, `is_completed`, `assigned_to_staff_id`, `assigned_to_youth_id`, `created_by_id`

---

## Migration

**File:** `alembic/versions/31deeabbae57_unify_notes_system.py`  
**Chain:** `... → 4e96020a12d7 → 31deeabbae57`

Steps:
1. Add new columns (`entity_type`, `entity_id`, `is_pinned`, `created_by_user_id`) + index
2. Backfill `created_by_user_id` from old `created_by_id` via staff → user email join
3. Backfill `entity_type`/`entity_id` from old `assigned_to_youth_id`
4. Migrate `youth_notes` rows into `notes` (with `entity_type='youth'`)
5. Drop old columns + `youth_notes` table (batch mode for SQLite)

---

## API Endpoints

All under `/api/notes/`:

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/` | List notes with filtering (search, category, priority, status, entity_type, entity_id, is_pinned, date range) |
| `GET` | `/{id}` | Get single note |
| `POST` | `/` | Create note (`created_by_user_id` set from JWT) |
| `PUT` | `/{id}` | Update note |
| `DELETE` | `/{id}` | Delete note |
| `POST` | `/{id}/complete` | Set status to `completed` |
| `POST` | `/{id}/reopen` | Set status back to `active` |
| `POST` | `/{id}/pin` | Toggle `is_pinned` |

### Removed Endpoints

- `GET /api/youth/{id}/notes`
- `POST /api/youth/{id}/notes`
- `DELETE /api/youth/notes/{id}`
- `GET /api/notes/upcoming`

---

## Backend Files Changed

| File | Action |
|------|--------|
| `app/models/enums.py` | Replaced `RecurrencePattern` with `NoteCategory` |
| `app/models/note.py` | Rewritten — new schema, User FK, entity linking |
| `app/models/youth.py` | Removed `youth_notes` relationship |
| `app/models/__init__.py` | Updated exports |
| `app/schemas/note.py` | Rewritten — `UserSummary`, no recurrence/reminder fields |
| `app/schemas/youth.py` | Removed `YouthNoteCreate` |
| `app/schemas/__init__.py` | Updated exports |
| `app/services/note_service.py` | Rewritten — rich filtering, search, pin toggle |
| `app/routes/notes.py` | Rewritten — thin handlers, new endpoints |
| `app/routes/youth.py` | Removed 3 youth_notes endpoints; updated profile query |
| `tests/conftest.py` | Updated `make_note_data` signature |
| `tests/test_notes.py` | Rewritten — new tests for pin, entity, search, category |
| `tests/test_youth.py` | Removed `TestYouthNotes` class |

---

## Frontend Files Changed

| File | Action |
|------|--------|
| `src/types/index.ts` | New `NoteCategory`, `NotePriority`, `NoteStatus`, `UserSummary` types; updated `Note`, `CreateNoteData`, `UpdateNoteData` |
| `src/services/api.ts` | Added `completeNote`, `reopenNote`, `togglePinNote` |
| `src/hooks/mutations/useNoteMutations.ts` | Added `useCompleteNote`, `useReopenNote`, `useTogglePinNote` |
| `src/pages/Notes.tsx` | Rewritten (726 → ~230 lines) using shared components |
| `src/components/QuickNotes.tsx` | Rewritten to use React Query + unified API |
| `src/pages/YouthProfile.tsx` | Uses unified notes API with entity filter |
| `src/pages/Dashboard.tsx` | Updated `date_created` → `start_date` |

### New Shared Components (`src/components/notes/`)

| File | Description |
|------|-------------|
| `noteConstants.ts` | Category/priority/status arrays + label/color helpers |
| `NoteCard.tsx` | Reusable card with pin, priority chip, category chip, actions |
| `NoteForm.tsx` | Dialog form for create/edit with all fields |
| `NoteFilters.tsx` | Search + filter bar (category, priority, status) |
| `index.ts` | Barrel export |

---

## Test Results

**185 backend tests passing** — all note tests updated/added, no regressions.  
**0 new TypeScript errors** — frontend type-checks cleanly.
