# TODO 05 — Extract Shared UI Patterns

## Status: COMPLETE
**Completed:** 2026-02-21

**Priority:** MEDIUM (reduces boilerplate across ~20 pages)  
**Estimated effort:** 30 minutes

## Repeated Patterns to Extract

1. **Loading state** — `if (loading) return <CircularProgress />` in ~20 pages
2. **Error/success alerts** — `useState<string | null>(null)` + `<Alert>` + `<Snackbar>` in every CRUD page
3. **Delete confirmation dialog** — `if (!confirm('Are you sure...'))` scattered everywhere
4. **Page header** — `<Typography variant="h4">` + optional subtitle + action buttons

## Tasks

- [x] Create `components/common/LoadingSpinner.tsx`
- [x] Create `components/common/AlertSnackbar.tsx`
- [x] Create `components/common/ConfirmDialog.tsx`
- [x] Create `components/common/PageHeader.tsx`
- [x] Update pages to use shared components

**Lines saved:** ~300-400
