# SIR Incident Types — Migration Plan

## Goal
Replace or augment the current `severity` field on SIRs with a predefined list of incident types.

## Current State
- `severity` is a plain string column validated by `SIRSeverity` enum (Low, Medium, High, Critical)
- `status` is a plain string column validated by `SIRStatus` enum (Open, In Progress, Under Review, Closed)
- No incident type categorization exists
- Service layer is bare `CRUDBase` with no custom logic

## Decision Points (before implementation)
1. **Static enum vs. database table?**
   - **Static enum**: Hardcoded list in `models/enums.py`, fast, no admin UI needed
   - **Database table**: `sir_incident_types` table with CRUD, admins can add/edit/remove types at runtime
2. **Replace severity or coexist?**
   - Option A: Remove `severity`, replace with `incident_type`
   - Option B: Keep `severity` AND add `incident_type` (categorize what happened + how bad it was)

## Changes Required

### Backend
1. **Model** (`backend/app/models/sir.py`)
   - If database table: create `SIRIncidentType` model (id, name, description, is_active, sort_order)
   - Add `incident_type_id` FK column to `SIR` (or replace `severity`)
   - Add relationship

2. **Schema** (`backend/app/schemas/sir.py`)
   - Update `SIRCreate`, `SIRUpdate` to accept `incident_type_id`
   - Update `SIRResponse` to include incident type details
   - If database table: create `SIRIncidentTypeCreate/Response` schemas

3. **Service** (`backend/app/services/sir_service.py`)
   - If database table: create `SIRIncidentTypeService` (CRUDBase)
   - Validate incident_type_id exists on SIR create/update

4. **Routes** (`backend/app/routes/sirs.py`)
   - If database table: add CRUD endpoints for `/api/sirs/incident-types/`
   - Update SIR list endpoint to support filtering by incident_type_id

5. **Migration**
   - `cd backend && ./migrate.sh create "add_sir_incident_types"`
   - Alembic migration to add table (if DB approach) and alter `sirs` table

### Frontend
6. **Types** (`frontend/src/types/index.ts`)
   - Add `SIRIncidentType` interface
   - Update `SIR` and `CreateSIRData` with `incident_type_id`

7. **API** (`frontend/src/services/api.ts`)
   - Add `listSIRIncidentTypes()` method (if DB table)

8. **Form** (`frontend/src/pages/SIRs.tsx`)
   - Replace severity dropdown with incident type selector
   - Fetch incident types for the dropdown

9. **Chip colors** (`frontend/src/utils/chipColors.ts`)
   - Update or add mapping for incident types

## Frontend-Only Gaps to Fix Now (no backend changes)
- Add "Critical" to severity dropdown (backend already supports it)
- Add "Under Review" to status dropdown (backend already supports it)
- Update `chipColors.ts` to handle "Critical" and "Under Review"
