# CM Assistant Dashboard — Copilot Instructions

## Project Overview

Case Manager Assistant Dashboard for a juvenile residential facility. Full-stack app that tracks youth residents, staff, disciplinary writeups, visitations, room assignments, phase progression, SIRs (Significant Incident Reports), notes, spreadsheets, and a knowledge base.

**This is an internal tool — not public-facing.** All users are authenticated staff.

## Tech Stack

### Backend (Python — FastAPI)
- **Framework:** FastAPI 0.129 with Pydantic v2 schemas
- **ORM:** SQLAlchemy 2.0 (declarative base)
- **Database:** SQLite (file: `data/cm_dashboard.db`)
- **Migrations:** Alembic (autogenerate from models)
- **Auth:** JWT (access + refresh tokens) via python-jose, bcrypt password hashing
- **Rate limiting:** slowapi
- **PDF generation:** ReportLab + PyPDF2 for writeup/report PDFs
- **Data processing:** pandas + openpyxl for spreadsheet imports
- **Search:** Meilisearch (optional, for knowledge base)
- **Runtime:** uvicorn, Python 3.13

### Frontend (TypeScript — React)
- **Framework:** React 18 with TypeScript (strict mode)
- **Build:** Vite 5 (dev port 3000, proxies `/api` → `localhost:8000`)
- **UI:** MUI 5 (Material UI) with custom theme system
- **State:** React Query v5 (`@tanstack/react-query`) for server state
- **Routing:** React Router v6 — BUT the app uses a **tab-based navigation system** (CRMLayout + TabContext), not traditional page routing
- **Forms:** react-hook-form
- **Tables:** @tanstack/react-table
- **HTTP client:** Axios with interceptors (auto token refresh)
- **Charts:** Recharts + Chart.js
- **Drag-and-drop:** @hello-pangea/dnd
- **PDFs:** pdfmake (client-side) + pdfjs-dist (viewer)
- **Markdown:** MDXEditor for knowledge base articles
- **Testing:** Vitest + Testing Library

### PDF Reports (jsreport)
- Standalone jsreport server on port 5488
- Chrome-PDF rendering, filesystem template store
- Used for complex PDF report generation

## Project Structure

```
backend/
  app/
    main.py          — FastAPI app, router registration, CORS, rate limiting
    config.py        — All settings from env/.env (paths, DB URL, JWT, CORS, Meilisearch)
    database.py      — SQLAlchemy engine, SessionLocal, Base, get_db dependency
    models/          — SQLAlchemy models (one file per entity)
    schemas/         — Pydantic v2 schemas (one file per entity)
    services/        — Business logic (CRUDBase pattern, one file per entity)
    routes/          — FastAPI routers (thin layer calling services)
    utils/           — Auth, PDF generators, exceptions, WebSocket manager
  alembic/           — Migration scripts
  tests/             — pytest tests with httpx TestClient

frontend/
  src/
    App.tsx          — Root: theme, auth, tab system, deep-link handler
    main.tsx         — Entry: React Query provider setup
    services/api.ts  — Axios ApiClient singleton (all API methods)
    types/index.ts   — TypeScript interfaces for all entities
    context/         — AuthContext, TabContext, ThemeContext
    hooks/           — useCrudResource, useSpreadsheetWS, useOpenPage
    config/          — tabRegistry.ts (tab definitions), themes.ts
    components/      — Shared UI + feature components (analytics/, writeups/, youth/, notes/, etc.)
    pages/           — Page components (one per feature/view)

data/                — SQLite DB, PDFs, photos (gitignored)
jsreport/            — jsreport server config + templates
```

## Architecture Patterns

### Backend Patterns
- **Service layer:** All business logic in `services/`. Routes are thin — validate input, call service, return response. Services extend `CRUDBase[Model, CreateSchema, UpdateSchema]` for standard CRUD.
- **Dependency injection:** `get_db` yields SQLAlchemy sessions. `get_current_user` validates JWT. Both injected via FastAPI `Depends()`.
- **Auth flow:** Login returns access + refresh JWTs. Access tokens expire in 60min. Refresh tokens in 7 days. Token revocation via `token_blocklist` table (JTI-based).
- **Schemas:** Pydantic v2 with `model_config = ConfigDict(from_attributes=True)`. Separate Create/Update/Response schemas per entity.
- **Error handling:** Custom exceptions in `utils/exceptions.py` (NotFoundError, ValidationError, ConflictError). Services raise these, FastAPI converts to HTTP responses.
- **PDF generation:** Multiple generator classes in `utils/` — each extends a base pattern. PDFs stored in `data/writeup_pdfs/`, temp processing in `data/temp_pdfs/`.

### Frontend Patterns
- **Tab-based navigation:** No traditional page routing. `TabContext` manages open tabs. `CRMLayout` renders active tab content. `tabRegistry.ts` maps component keys to lazy-loaded components. Deep-link handler converts URL paths to tab opens.
- **API layer:** Single `ApiClient` class in `services/api.ts` with methods for every endpoint. Auto-injects JWT, handles 401 refresh, force-logout on failure.
- **React Query:** Server state managed via `@tanstack/react-query`. 5-min stale time, 10-min GC. Query keys follow `['entity', id?]` convention.
- **Generic CRUD hook:** `useCrudResource` provides list/create/update/delete with React Query integration.
- **Theme system:** Custom ThemeContext wraps MUI ThemeProvider. Multiple theme options.

## API Routes

All routes prefixed with `/api/`:

| Prefix | Entity | Notes |
|--------|--------|-------|
| `/api/auth` | Authentication | login, logout, refresh, me |
| `/api/youth` | Youth residents | CRUD + photo upload + detailed view |
| `/api/staff` | Staff + JSW + Contractors | Nested under staff router |
| `/api/writeups` | Disciplinary writeups | Also: offense-categories, resident-responses, board-outcomes, PDFs, reports |
| `/api/visitations` | Visitation records | |
| `/api/approved-visitors` | Approved visitors | Per-youth visitor management |
| `/api/sirs` | Significant Incident Reports | |
| `/api/room-assignments` | Dorm room assignments | Dorms: McCall, Lassen, Adams |
| `/api/notes` | Staff notes | Polymorphic: youth, staff, general |
| `/api/phase-timeline` | Phase progression tracking | |
| `/api/reports` | Report generation | Various PDF reports |
| `/api/folder-snapshots` | Folder snapshots | |
| `/api/audit-configs` | Audit configurations | |
| `/api/spreadsheets` | Collaborative spreadsheets | Also WebSocket at /ws/spreadsheets |
| `/api/kb` | Knowledge base | Articles, categories, tags |

## Data Model Relationships

**Youth** is the central entity. Connected to:
- Staff (case_manager, therapist) via FK
- JSW via FK
- Writeups → OffenseCategory, ResidentResponse, DisciplinaryBoardOutcome
- Visitations → ApprovedVisitor
- RoomAssignments (dorm + room)
- SIRs
- PhaseRecords (weekly points tracking)
- Notes
- FolderSnapshots

## Key Domain Concepts

- **Phases:** Youth progress through numbered phases (1-5) with sub-levels. "RED LEVEL" is a disciplinary status. Phase freeze pauses progression.
- **Security types:** "Hardware Secure" vs "Staff Secure" — classification levels.
- **Writeup workflow:** Draft → Submitted → Pending_Board_Review → Closed. Each writeup links to an offense category and may have a board hearing.
- **Dorms:** McCall, Lassen, Adams — each with specific room configurations defined in `DORM_CONFIG`.
- **SIR:** Significant Incident Report — documents serious incidents involving youth.

## Dev Commands

```bash
# Start everything
./run.sh

# Backend only
cd backend && source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Frontend only
cd frontend && npm run dev

# Database migrations
cd backend && ./migrate.sh status|upgrade|create|history|downgrade

# Run backend tests
cd backend && python -m pytest

# Run frontend tests
cd frontend && npm test
```

## Coding Conventions

- **Backend:** Keep routes thin. Business logic in services. Use CRUDBase for standard operations. Always validate FKs exist before creating records.
- **Frontend:** Use React Query for data fetching. Use `api.ts` methods — don't create raw axios calls. Use MUI components. Follow tab-based navigation pattern.
- **Naming:** Python: snake_case. TypeScript: camelCase for variables, PascalCase for components/types.
- **Enums:** Being migrated from string literals to proper enums (see `models/enums.py`). Check `WriteupStatus`, `DisciplinaryBoardOutcomeType`, `DormName` for current enums.
