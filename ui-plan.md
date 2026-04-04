Phase 1 — Critical: Data Loss Prevention & Accessibility Foundation
Issues: H1-1, H3-3, A11Y-1 through A11Y-5. Must complete before Phase 2.

Step 1.1: Writeup Draft Auto-Save (H1-1)

Create useAutoSave(key, data, delay) hook → new file frontend/src/hooks/useAutoSave.ts
Debounce writes to localStorage keyed by writeup_draft_${id || 'new'}
On mount, detect existing draft → show "Restore draft?" MUI Alert banner
Clear draft on successful save/submit
Wire into Writeups.tsx form state (~L363)
Reference pattern: KnowledgeBaseArticleEditor.tsx L38-150 has 5s debounce autosave — adapt timer logic, target localStorage instead of backend
Step 1.2: Unsaved Changes Warning (H3-3)

Add dirtyTabs: Set<string> + markDirty(tabId) / markClean(tabId) to TabContext.tsx
In closeTab() (~L85): if dirty, show MUI <Dialog> ("Unsaved changes. Discard?")
Add window.beforeunload listener when any tab is dirty
Forms opt-in by calling markDirty() on change, markClean() on save
Step 1.3: aria-label on All IconButtons (A11Y-3)

Systematic sweep of 100+ <IconButton> instances across src
Add descriptive aria-label to every one (Tooltip is visual-only, not sufficient)
Highest-count files: SpreadsheetView.tsx (10), AuditTool.tsx (6), Visitations.tsx (5), QuickNotes.tsx (4), NoteCard.tsx (~4)
Step 1.4: Skip-to-Content Link (A11Y-2)

CRMLayout.tsx: add <a href="#main-content" className="skip-link">Skip to main content</a> as first child + id="main-content" on content container
index.css: add .skip-link — off-screen by default, visible on :focus, high z-index
Step 1.5: Form Validation ARIA (A11Y-5)

For every form input with validation: add aria-invalid={!!error}, aria-describedby="fieldname-error" on input, matching id on error text
Priority files: Writeups.tsx (15 fields), LoginPage.tsx, DormAssignments.tsx
Step 1.6: Color-Independent Status Indicators (A11Y-4)

chipColors.ts: extend each mapping to include an icon (Draft→EditIcon, Submitted→SendIcon, Pending→GavelIcon, Closed→CheckCircleIcon; severity Low→InfoIcon, Med→WarningIcon, High→ErrorIcon)
Update all <Chip> consumers to render with icon prop
Phase 2 — High-Impact UX
Issues: H7-1, H4-2, H8-1, H7-3, H1-2, H9-1, H9-2, A11Y-6. Depends on Phase 1.

Step 2.1: Centralized Toast System (H4-2)

Create frontend/src/context/SnackbarContext.tsx — SnackbarProvider + useSnackbar() hook exposing showSnackbar(message, severity)
Wrap app in App.tsx; renders single <Snackbar> with queue (stack ≤3)
Migrate per-page snackbar states from CaseloadManager.tsx, FilePathTree.tsx, KnowledgeBaseArticleEditor.tsx
Step 2.2: Writeup Stepper Form (H8-1)

Writeups.tsx: replace flat 15-field form with MUI <Stepper> (3 steps):
Incident Details (7 fields) → 2. Youth Response (2 fields) → 3. Board Review (4 fields, conditional)
Per-step validation before "Next"; auto-save at each transition via Step 1.1
Step 2.3: Keyboard Shortcuts (H7-1)

Create frontend/src/hooks/useGlobalShortcuts.ts
Ctrl/Cmd+K → focus Start Menu search, Ctrl/Cmd+N → new writeup, Ctrl/Cmd+W → close tab (with dirty check), Ctrl/Cmd+1-9 → switch tab, ? → shortcuts help dialog
Register in CRMLayout.tsx or App.tsx
Step 2.4: Persist Filter State (H7-3)

Create frontend/src/hooks/usePersistedFilters.ts — syncs to sessionStorage by tab type
Apply to writeup, youth, notes, SIR, and visitation list filters
Step 2.5: Consistent Loading States (H1-2)

Create frontend/src/components/common/PageSkeleton.tsx with variants: TableSkeleton, FormSkeleton, CardGridSkeleton
Replace all inconsistent loading (spinner vs blank) to use skeletons with React Query isLoading
Step 2.6: Human-Friendly Errors + Scroll-to-Error (H9-1, H9-2)

errorHandler.ts: add mapping dict ("field required" → "This field is required", etc.)
Add scrollToError(fieldName) using document.querySelector('[name=X]').scrollIntoView()
Replace JSON.stringify fallback (~L28-31) with mapped messages
Step 2.7: Visible Focus Indicators (A11Y-6)

themes.ts: add MuiButtonBase override with &:focus-visible { outline: 2px solid, outlineOffset: 2px } to all 11 themes
index.css: add global :focus-visible fallback for non-MUI elements
Phase 3 — Efficiency Features
Steps are mostly independent — can parallelize across engineers.

Step	Issue	What	Key File(s)
3.1	H7-4	"Recent" section in Start Menu (last 5 tabs)	TabContext.tsx, StartMenu.tsx
3.2	H7-2	Bulk operations (checkbox select + batch actions) on writeup/note lists	WriteupTable.tsx, Notes.tsx
3.3	H10-1	First-time onboarding tour (3 steps, localStorage gated)	Dashboard.tsx
3.4	H10-2, H2-3	Domain glossary tooltips (<DomainTerm> component)	New: utils/domainGlossary.ts
3.5	H6-2	Youth quick-preview popover (hover over name in any list)	New: components/youth/YouthQuickPreview.tsx
3.6	H6-3	Notes — show linked youth/staff name prominently on card	NoteCard.tsx
3.7	H4-3	Consistent date formatting utility (relative <24h, absolute otherwise)	New: utils/dateFormat.ts, audit all pages
3.8	H3-2	Writeup status revert (Submitted → Draft)	Writeups.tsx + backend route needed
3.9	H5-2	Upload format help text on all file upload areas	Upload components across app
3.10	H5-3	Room reassignment warning (check active writeups/notes)	DormAssignments.tsx + may need backend endpoint
3.11	H1-3	Tab limit warning (badge at 8/10, toast at 10/10)	TabContext.tsx
3.12	H1-4	Dorm capacity indicators ("X/Y occupied")	DormAssignments.tsx
3.13	H6-1	Fuzzy search in Start Menu (replace .includes())	StartMenu.tsx
3.14	H1-5	Phase timeline chart legend for multi-youth overlay	Phase timeline chart component
Phase 4 — Advanced & Polish
Lower priority. Some need design mockups or backend changes first.

Step	Issue	What	Key File(s)
4.1	H5-1	Spreadsheet cell locking + conflict resolution via WebSocket	SpreadsheetView.tsx + backend WS changes
4.2	MOB-1	Mobile card view fallback for data tables (<768px)	DataTable.tsx
4.3	MOB-3	Start Menu responsive (full-width sheet on mobile)	StartMenu.tsx
4.4	MOB-2	Spreadsheet touch optimization / read-only mobile view	SpreadsheetView.tsx
4.5	A11Y-7	High-contrast themes (light + dark, WCAG AAA 7:1)	themes.ts
4.6	H8-2	YouthProfile accordion — collapse by default, expand/collapse all	YouthProfile.tsx
4.7	H8-3	Dashboard card pinning + personalization	Dashboard.tsx
4.8	H2-1	Visual dorm floor-plan layout (needs design mockup first)	DormAssignments.tsx
4.9	—	Smart defaults: auto-fill today's date, recent youth autocomplete	Writeups.tsx
Verification Checklist
Phase 1:

npx lighthouse http://localhost:3000 --only-categories=accessibility — baseline score improvement
Keyboard-only: Tab login → dashboard → writeup → all elements reachable with visible focus
VoiceOver: Navigate to any IconButton → announces purpose ("Delete writeup, button")
Fill writeup form → close tab → reopen → "Restore draft?" appears with prior data
Edit form → close tab → "Unsaved changes" dialog appears
Press Tab on load → skip link focuses → Enter jumps to main content
Phase 2:
7. Ctrl+K → search focuses; Ctrl+N → new writeup; ? → shortcut help
8. Writeup form → 3-step stepper, validates per step
9. Trigger error → human-readable message + auto-scroll to field
10. Apply filters → nav away → return → filters restored
11. CRUD operations across 5+ pages → toasts via centralized system
12. DevTools → Emulate Protanopia → all status chips distinguishable by icon

Phase 3/4:
13. Start Menu "Recent" section shows last 5 tabs
14. Clear localStorage → first load → onboarding tour appears
15. Hover domain terms → tooltip explanations
16. 375px viewport → cards stack, Start Menu full-width, tables render as cards
17. High Contrast theme → 7:1 contrast ratio verified

Decisions
IconButton approach: Direct aria-label sweep (not a wrapper component) — less refactoring, same outcome
Form library: Keep useState in Writeups — migrating to react-hook-form is out of scope
Auto-save target: localStorage (not backend) — simpler, no API changes, works offline
Toast system: Build on MUI Snackbar (no third-party lib) — smaller bundle, familiar pattern
Phase ordering: 1 → 2 strictly sequential. Phases 3 and 4 steps are independent and parallelizable
Backend coordination needed: Steps 3.8 (status revert), 3.10 (room warning), 4.1 (cell locking) — flag separately for backend engineer
Further Considerations
User testing — Validate top 10 findings with 3-5 case managers in 30-min sessions before Phase 3 to confirm fixes match real workflows
Performance budget — Establish <3s load / <100ms interaction targets + Web Vitals instrumentation before Phase 4 optimization work
Analytics — Lightweight event tracking (tab opens, form submissions) added in Phase 3 would make Phase 4 prioritization data-driven