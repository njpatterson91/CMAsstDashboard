# TODO 02 — Enums & Magic Strings

## Status: NOT STARTED

## Goal
Replace scattered magic strings with validated Python enums so invalid status values
are impossible at the schema level.

---

## Tasks

### 2.1 Expand `app/models/enums.py`
Currently only has `SecurityLevel`. Add:
- [ ] `WriteupStatus` — `Draft`, `Submitted`, `Pending_Board_Review`, `Closed`
- [ ] `SIRStatus` — `Open`, `In_Progress`, `Closed`
- [ ] `SIRSeverity` — `Low`, `Medium`, `High`, `Critical`
- [ ] `NoteStatus` — `active`, `completed`, `cancelled`
- [ ] `NoteCategory` — `general`, `medical`, `behavioral`, `educational`, `family`, `legal`
- [ ] `VisitorStatus` — `pending`, `approved`, `rejected`
- [ ] `VisitStatus` — `Scheduled`, `Completed`, `Cancelled`, `No_Show`
- [ ] `VisitType` — `Family`, `Legal`, `Professional`, `Other`
- [ ] `RoomAssignmentStatus` — `active`, `inactive`
- [ ] `YouthStatus` — `Active`, `Dismissed`
- [ ] `DormName` — `Alpha`, `Bravo`, `Charlie`, `Delta`
- [ ] `PhaseLevel` — the various phase names used in the system

### 2.2 Use Enums in Schemas
- [ ] Update Pydantic schemas to validate enum string fields
- [ ] Use `Literal[...]` or enum validators for status fields

### 2.3 Use Enums in Route Logic  
- [ ] Replace all hardcoded status string comparisons in routes with enum references
- [ ] Replace dorm structure dicts (hardcoded 3× in room_assignments + dorm_pdf_generator) with a single `DORM_CONFIG` constant

---

## Expected Outcome
- All status/category fields validated at the API boundary
- Single source of truth for valid values
- IDE autocomplete for status values
