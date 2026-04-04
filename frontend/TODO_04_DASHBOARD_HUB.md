# TODO 04 — Extract DashboardHub Generic Component

## Status: COMPLETE
**Completed:** 2026-02-21

**Priority:** MEDIUM (large dedup)  
**Estimated effort:** 20 minutes

## Problem

6 nearly identical dashboard pages (CoreDashboard, StaffDashboard, BMSDashboard, VisitationDashboard, ToolsDashboard, ReportsDashboard) — ~665 lines of copy-pasted Grid+Card layouts.

## Tasks

- [x] Create `components/DashboardHub.tsx` — config-driven dashboard hub component
- [x] Refactor `CoreDashboard.tsx` to use `DashboardHub`
- [x] Refactor `StaffDashboard.tsx` to use `DashboardHub`
- [x] Refactor `BMSDashboard.tsx` to use `DashboardHub`
- [x] Refactor `VisitationDashboard.tsx` to use `DashboardHub`
- [x] Refactor `ToolsDashboard.tsx` to use `DashboardHub`
- [x] Refactor `ReportsDashboard.tsx` to use `DashboardHub`

**Lines saved:** ~550
