# Frontend Duplication Audit Report

**Codebase**: `frontend/src/` — 20,690 lines across ~70 TypeScript/TSX files  
**Date**: 2025-07-17  
**Scope**: READ-ONLY analysis — no changes made

---

## A. Tech Stack Summary

| Layer | Library | Version | Status |
|-------|---------|---------|--------|
| UI Framework | React | 18 | Active |
| Component Library | MUI (Material UI) | 5.18.0 | Active — every page uses it |
| Routing | React Router | 6.18.0 | Minimal — only `/login` and `*` routes; app uses custom tab system |
| Server State | TanStack React Query | 5.90.21 | **3 of 25 pages migrated** (85% still use raw `apiClient`) |
| Form Handling | react-hook-form | 7.48.0 | **UNUSED** — 0 imports anywhere in src/ |
| Table Library | @tanstack/react-table | 8.10.3 | **UNUSED** — 0 imports anywhere in src/ |
| Charts (A) | Recharts | 3.7.0 | Used in 3 analytics components |
| Charts (B) | Chart.js + react-chartjs-2 | 4.5.1 | Used in 2 pages (YouthProfile, PhaseTimeline) |
| HTTP | Axios | (transitive via api.ts) | Active — singleton `ApiClient` class |
| PDF Generation | pdfmake | 0.2.x | Active via `utils/pdfGenerator.ts` |
| Build | Vite | 5.x | Active |
| Language | TypeScript | 5.2 | Active |
| Test | Vitest | (in devDeps) | 3 test files exist |

**Key finding**: `react-hook-form` (7.48.0) and `@tanstack/react-table` (8.10.3) are phantom dependencies — installed but zero imports exist.

---

## B. Top 10 Duplication Areas

### 1. CRUD Management Pages — ~90% Structural Overlap (est. 600+ duplicate lines)

**Files**: 
- [StaffManagement.tsx](src/pages/StaffManagement.tsx) (302 lines)
- [JSWManagement.tsx](src/pages/JSWManagement.tsx) (273 lines)
- [ContractorManagement.tsx](src/pages/ContractorManagement.tsx) (313 lines)
- [SIRs.tsx](src/pages/SIRs.tsx) (371 lines)

These four files share an identical architecture:
- `useState` for `items[]`, `loading`, `error`, `success`, `openDialog`, `editingItem`, `formData`, `formErrors`
- `useEffect` → `fetchData()` on mount
- Manual `apiClient.listXxx()` / `apiClient.createXxx()` / `apiClient.updateXxx()` / `apiClient.deleteXxx()`
- Inline `CircularProgress` centered loading state
- Inline `Alert severity="error"` / `Alert severity="success"` blocks
- MUI `Table` → `TableHead` (with dark-mode background) → `TableBody` → map rows → Edit/Delete `IconButton`s
- `Dialog` → `DialogTitle` → `DialogContent` → form fields → `DialogActions` (Cancel/Save)
- `confirm('Are you sure...')` for delete

A single generic `<CrudPage>` component could replace ~800 lines across these 4 files.

### 2. `getYouthName()` Helper — Duplicated in 10 Files

The exact same function appears in:

| File | Line |
|------|------|
| [Writeups.tsx](src/pages/Writeups.tsx) | L137, L400, L947 (3 copies in ONE file) |
| [SIRs.tsx](src/pages/SIRs.tsx) | L152 |
| [YouthTracking.tsx](src/pages/YouthTracking.tsx) | L227 |
| [DormAssignments.tsx](src/pages/DormAssignments.tsx) | L104 |
| [PendingApproval.tsx](src/pages/PendingApproval.tsx) | L182 |
| [ApprovedVisitors.tsx](src/pages/ApprovedVisitors.tsx) | L475 |
| [Visitations.tsx](src/pages/Visitations.tsx) | L297 |
| [WriteupTable.tsx](src/components/writeups/WriteupTable.tsx) | L34 |
| [WriteupAnalyticsTable.tsx](src/components/analytics/WriteupAnalyticsTable.tsx) | L49 |

Pattern: `const getYouthName = (youthId: number) => { const youth = youths.find(y => y.id === youthId); return youth ? \`${youth.first_name} ${youth.last_name}\` : 'Unknown' }`

This should be a single shared utility in `utils/` or a custom hook.

### 3. Inline Error/Success Alert Pattern — 26 + 14 = 40 Instances

Nearly every page contains this boilerplate:
```tsx
{error && (
  <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
    {error}
  </Alert>
)}
{success && (
  <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
    {success}
  </Alert>
)}
```

An `AlertSnackbar` component already exists at [components/common/AlertSnackbar.tsx](src/components/common/AlertSnackbar.tsx) but has **0 imports** — it is completely unused. Pages instead duplicate the inline `Alert` pattern.

### 4. PDF Blob Download Pattern — 11 Files, 22 Occurrences

The identical download-a-blob-as-file pattern appears across:

**Files**: [WriteupReport.tsx](src/pages/WriteupReport.tsx), [CommissaryReport.tsx](src/pages/CommissaryReport.tsx), [WackyWednesdayReport.tsx](src/pages/WackyWednesdayReport.tsx), [Phase5Report.tsx](src/pages/Phase5Report.tsx), [YouthRosterReport.tsx](src/pages/YouthRosterReport.tsx), [PhaseTimeline.tsx](src/pages/PhaseTimeline.tsx), [DboardUpload.tsx](src/pages/DboardUpload.tsx), [WriteupQueue.tsx](src/pages/WriteupQueue.tsx)

```tsx
const url = window.URL.createObjectURL(new Blob([response.data as BlobPart]))
const link = document.createElement('a')
link.href = url
link.setAttribute('download', `filename.pdf`)
document.body.appendChild(link)
link.click()
link.remove()
window.URL.revokeObjectURL(url)
```

This 7-line pattern is copy-pasted ~11 times. A single `downloadBlob(data, filename)` utility would eliminate all of them.

### 5. Report Pages — 3 Near-Identical Pages (~400 duplicate lines)

**Files**:
- [WriteupReport.tsx](src/pages/WriteupReport.tsx) (317 lines)
- [CommissaryReport.tsx](src/pages/CommissaryReport.tsx) (197 lines)  
- [WackyWednesdayReport.tsx](src/pages/WackyWednesdayReport.tsx) (197 lines)

CommissaryReport and WackyWednesdayReport are **97% identical**: same state variables, same date validation, same `handleGeneratePDF` function, same date range picker layout, same default-date-to-current-week `useEffect`, same error/success `Alert`s. The only differences are:
- API endpoint string
- Report title/description text
- Download filename

A single `<DateRangeReportPage>` component with props for title, endpoint, and description would replace all three.

### 6. TreeBranch / TreeNode Component — Duplicated Across 3 Files

An identical recursive tree renderer is copy-pasted into:
- [FilePathTree.tsx](src/pages/FilePathTree.tsx#L93) — `TreeBranch` component + `TreeNode` interface
- [FolderViewer.tsx](src/pages/FolderViewer.tsx#L60) — identical `TreeBranch` component + `TreeNode` interface
- [AuditTool.tsx](src/pages/AuditTool.tsx#L94) — similar `TreeNode` component (slightly different variant with folder picking)

The `TreeNode` interface and `TreeBranch` component in FilePathTree and FolderViewer are **character-for-character identical** (~50 lines each). These should be a single shared component.

### 7. React Query Adoption Gap — 22 of 25 Pages Bypass Hooks

Custom React Query hooks exist in `hooks/queries/` (7 files) and `hooks/mutations/` (8 files), but are used by only:
- [Dashboard.tsx](src/pages/Dashboard.tsx) — uses `useYouth`, `useWriteups`, `useNotes`
- [YouthTracking.tsx](src/pages/YouthTracking.tsx) — uses `useYouth`, `useStaff`, `useWriteups`
- [WriteupAnalytics.tsx](src/pages/WriteupAnalytics.tsx) — uses `useWriteups`, `useYouth`, `useStaff`, mutations
- [Taskbar.tsx](src/components/Taskbar.tsx) — uses `useWriteups`

**22 pages** call `apiClient` directly with manual `useState`/`useEffect` loading patterns, each reimplementing:
- `const [loading, setLoading] = useState(true)`
- `const [error, setError] = useState('')`
- `useEffect(() => { fetchData() }, [])`
- `try/catch` with `setError()`
- `finally { setLoading(false) }`

This is ~15–20 lines of boilerplate per page × 22 pages = **~350+ lines** of pure data-fetching duplication.

### 8. Inline Date Formatting — 30 Occurrences Across 15 Files

A `dateUtils.ts` utility exists with `formatDate()`, `formatDateTime()`, `formatDateCustom()`, `formatTime()` — but only **1 file** imports it ([YouthProfile.tsx](src/pages/YouthProfile.tsx#L52)).

**15 files** use inline `new Date(x).toLocaleDateString()` instead:
WriteupTable, YouthTable, WriteupAnalyticsTable, PointTotals, Notes, Writeups, WriteupQueue, FolderViewer, PhaseTimeline, DboardUpload, YouthTracking, WriteupAnalytics, AuditTool, Visitations, and even YouthProfile itself (which imports the utils but still has inline calls on some lines).

Additionally, several pages define their own local `formatDate` function (PhaseTimeline L267, DboardUpload L281, PointTotals L140) that conflicts with the utility.

### 9. Table Header Dark-Mode Styling — 8 Duplicated Blocks

Every page with a `<TableHead>` applies the same dark-mode-aware background:
```tsx
sx={{
  backgroundColor: theme.palette.mode === 'dark' 
    ? theme.palette.grey[800] 
    : theme.palette.grey[100]
}}
```

Found in: WriteupQueue, Writeups, PointTotals, StaffManagement, JSWManagement, ContractorManagement, SIRs, DormAssignments.

This should be a single `StyledTableHead` component or MUI theme override.

### 10. Phase Parsing Logic — Duplicated Across 3 Files

The identical regex for parsing phase strings like `"4(2)"` or `"RED LEVEL"` into numeric values appears in:
- [YouthProfile.tsx](src/pages/YouthProfile.tsx#L773) — in `<Line>` chart data mapping (~20 lines), **duplicated again** at line ~1110 inside the phase dialog
- [PhaseTimeline.tsx](src/pages/PhaseTimeline.tsx#L450) — identical `parsePhase` function

Pattern:
```tsx
if (phaseStr.toUpperCase().includes('RED LEVEL')) return 0;
const phaseMatch = phaseStr.match(/(\d+)(?:\((\d+)\))?/);
const phaseNum = parseInt(phaseMatch[1], 10);
const weekNum = phaseMatch[2] ? parseInt(phaseMatch[2], 10) : 1;
return phaseNum + (weekNum / 100);
```

This appears **3 times** across 2 files. YouthProfile contains **2 identical copies** of the entire Chart.js configuration (~40 lines each) for the phase chart.

---

## C. Specific Refactoring Opportunities

### C1. Create Generic CRUD Page Component
**Impact**: Eliminate ~800 lines  
**Files affected**: StaffManagement, JSWManagement, ContractorManagement, SIRs  
**Action**: Build a `<CrudPage<T>>` that accepts entity config (API endpoints, form fields, table columns, entity name) and renders the standard table + dialog + CRUD operations.

### C2. Extract `getYouthName` to Shared Utility
**Impact**: Eliminate ~40 duplicate function definitions  
**Action**: Move to `utils/entityHelpers.ts` as `getYouthName(youths: Youth[], youthId: number): string`. Consider also adding `getStaffName`, `getOffenseName` (also duplicated in Writeups.tsx).

### C3. Create `usePageAlerts()` Hook
**Impact**: Replace 40+ inline Alert blocks  
**Action**: Custom hook returning `{ error, success, setError, setSuccess, AlertBar }` where `AlertBar` renders the standard error/success alerts. Alternatively, adopt the existing `AlertSnackbar` component.

### C4. Extract `downloadBlob()` Utility
**Impact**: Eliminate ~77 lines (11 × 7 LOC)  
**Action**: Create `utils/downloadUtils.ts` with `downloadBlob(data: BlobPart, filename: string)`.

### C5. Create Generic `<DateRangeReportPage>` Component
**Impact**: Replace 3 report pages (~700 lines) with ~200 lines + config  
**Files**: WriteupReport, CommissaryReport, WackyWednesdayReport  
**Action**: Props: `title`, `description`, `endpoint`, `defaultDateRange`, `filenameTemplate`.

### C6. Extract Shared TreeBranch Component
**Impact**: Eliminate ~100 duplicate lines across FilePathTree, FolderViewer, AuditTool  
**Action**: Create `components/common/TreeBranch.tsx` with the shared `TreeNode` type and recursive renderer.

### C7. Complete React Query Migration
**Impact**: Eliminate ~350+ lines of `useState`/`useEffect` data-fetching boilerplate  
**Priority pages**: StaffManagement, JSWManagement, ContractorManagement, SIRs (the CRUD group), then Writeups, Notes, Visitations  
**Action**: Replace manual `fetchData` patterns with existing hooks from `hooks/queries/` and `hooks/mutations/`.

### C8. Centralize Date Formatting
**Impact**: Fix 30 inline formatting calls across 15 files  
**Action**: Replace all `new Date(x).toLocaleDateString()` with `formatDate()` from dateUtils. Remove local `formatDate` re-definitions in PhaseTimeline, DboardUpload, PointTotals.

### C9. Create `<StyledTableHead>` or Theme Override
**Impact**: Eliminate 8+ duplicated dark-mode table header blocks  
**Action**: Either a thin wrapper component or an MUI theme `components.MuiTableHead.styleOverrides` setting.

### C10. Extract Phase Parsing Utility + Phase Chart Component
**Impact**: Eliminate ~120 lines of duplicated chart config + phase parsing  
**Action**: Create `utils/phaseUtils.ts` with `parsePhaseToNumber()`. Create `<PhaseProgressionChart>` component used by both YouthProfile and PhaseTimeline.

---

## D. Dead Code & Unused Exports

### D1. `components/Layout.tsx` — 429 Lines of Dead Code
The old sidebar-based layout is **not imported anywhere**. `App.tsx` imports only `CRMLayout`. This file can be deleted entirely.

### D2. `react-hook-form` — Phantom Dependency
Listed in `package.json` with `^7.48.0` but has **zero imports** in the entire `src/` directory. Every form uses manual `useState` + `setFormData` patterns. Can be removed from `package.json`.

### D3. `@tanstack/react-table` — Phantom Dependency
Listed in `package.json` with `^8.10.3` but has **zero imports**. All tables use raw MUI `<Table>` components. Can be removed from `package.json`.

### D4. `components/common/AlertSnackbar.tsx` — Unused Component
Exists but has **zero imports** outside its own barrel export in `common/index.ts`.

### D5. `components/common/PageHeader.tsx` — Unused Component
Exists but has **zero imports**. Every page builds its own header with inline `<Typography variant="h4">`.

### D6. `hooks/useFormValidation.ts` — 170 Lines, Unclear Usage
This custom form validation hook exists but does not appear to be imported in any page (pages roll their own validation).

### D7. Dual Chart Libraries
Both **Recharts** (used in 3 analytics components) and **Chart.js + react-chartjs-2** (used in YouthProfile, PhaseTimeline) are installed. Consolidating to one library would reduce bundle size.

### D8. `utils/pdfGenerator.ts` — 152 Lines
Present in the repo but should be verified for actual usage since most PDF generation happens server-side via `apiClient.get(..., { responseType: 'blob' })`.

### D9. `ArrowBack` Icon Imported But Unused  
In [WriteupReport.tsx](src/pages/WriteupReport.tsx), [CommissaryReport.tsx](src/pages/CommissaryReport.tsx), [WackyWednesdayReport.tsx](src/pages/WackyWednesdayReport.tsx) — `ArrowBackIcon` is imported but never rendered.

---

## E. Most Similar Files — Merge Candidates

| File A | File B | Similarity | Merge Strategy |
|--------|--------|-----------|----------------|
| [StaffManagement.tsx](src/pages/StaffManagement.tsx) (302L) | [JSWManagement.tsx](src/pages/JSWManagement.tsx) (273L) | **~92%** | Generic CRUD page with entity config |
| [StaffManagement.tsx](src/pages/StaffManagement.tsx) (302L) | [ContractorManagement.tsx](src/pages/ContractorManagement.tsx) (313L) | **~90%** | Same — only field names differ |
| [CommissaryReport.tsx](src/pages/CommissaryReport.tsx) (197L) | [WackyWednesdayReport.tsx](src/pages/WackyWednesdayReport.tsx) (197L) | **~97%** | Single report page + config props |
| [FilePathTree.tsx](src/pages/FilePathTree.tsx) `TreeBranch` | [FolderViewer.tsx](src/pages/FolderViewer.tsx) `TreeBranch` | **100%** | Extract to shared component |
| [WriteupTable.tsx](src/components/writeups/WriteupTable.tsx) | [WriteupAnalyticsTable.tsx](src/components/analytics/WriteupAnalyticsTable.tsx) | **~70%** | Same column patterns, same `getYouthName`, similar status chips |
| [CoreDashboard.tsx](src/pages/CoreDashboard.tsx) | [StaffDashboard.tsx](src/pages/StaffDashboard.tsx) | **~95%** | Already using `DashboardHub` — consider data-driven config instead of separate files |
| [BMSDashboard.tsx](src/pages/BMSDashboard.tsx) | [VisitationDashboard.tsx](src/pages/VisitationDashboard.tsx) | **~95%** | Same pattern — all sub-dashboards are trivial wrappers |
| [ToolsDashboard.tsx](src/pages/ToolsDashboard.tsx) | [ReportsDashboard.tsx](src/pages/ReportsDashboard.tsx) | **~90%** | Also trivial wrappers |

### Hub Dashboards Consolidation
The 5 sub-dashboard pages (CoreDashboard, StaffDashboard, BMSDashboard, VisitationDashboard, ToolsDashboard, ReportsDashboard) are each just an array of modules passed to `<DashboardHub>`. They total ~160 lines but could be replaced by a single config object in `tabRegistry.ts` — reducing to 0 separate files.

---

## Summary Statistics

| Metric | Value |
|--------|-------|
| Total source lines | 20,690 |
| Estimated duplicate/boilerplate lines | ~2,500–3,000 (12–15%) |
| Pages using React Query hooks | 3 of 25 (12%) |
| Pages calling apiClient directly | 25 of 25 (100%) |
| Files with `getYouthName()` | 10 |
| Shared common components that exist | 4 (LoadingSpinner, ConfirmDialog, AlertSnackbar, PageHeader) |
| Shared common components actually used | 2 (LoadingSpinner: 2 imports, ConfirmDialog: 4 imports) |
| Unused npm dependencies | 2 (react-hook-form, @tanstack/react-table) |
| Dead code files | 1 (Layout.tsx — 429 lines) |
| Chart libraries installed | 2 (Recharts + Chart.js) |
| Inline date formatting calls (should use dateUtils) | 30 across 15 files |
| PDF blob download copies | 11 |
