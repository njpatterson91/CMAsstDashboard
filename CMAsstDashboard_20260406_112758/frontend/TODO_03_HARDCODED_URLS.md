# TODO 03 — Fix Hardcoded URLs & API Access

## Status: COMPLETE
**Completed:** 2026-02-21

**Priority:** HIGH (security & deployment blocker)  
**Estimated effort:** 15 minutes

## Problems

1. `YouthProfile.tsx` — uses raw `axios.get('http://localhost:8000/api/...')` bypassing auth interceptor
2. `YouthProfile.tsx` — iframe src with hardcoded `http://localhost:8000/api/writeups/pdf/...`
3. `AdminPanel.tsx` — uses raw `fetch('http://localhost:8000/api/admin/reset-database')`

## Tasks

- [x] Replace all raw `axios` calls in `YouthProfile.tsx` with `apiClient` methods
- [x] Replace `fetch()` in `AdminPanel.tsx` with `apiClient` methods
- [x] Ensure iframe PDF URLs use `apiClient.getWriteupPDFUrl()` or env-based URL
- [x] Remove raw `axios` import from `YouthProfile.tsx`
