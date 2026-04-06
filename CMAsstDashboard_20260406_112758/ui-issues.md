Heuristic Evaluation Findings (47 Issues)
H1: Visibility of System Status
ID	Sev	Finding
H1-1	HIGH	No draft auto-save for writeup form — 15+ field form loses all data if tab closed or browser crashes (Writeups.tsx)
H1-2	MED	Loading states inconsistent — some pages show spinner, others blank during fetch
H1-3	MED	Tab limit (max 10) silently fails with no advance warning (TabContext.tsx)
H1-4	LOW	No capacity indicators on dorm room grid (DormAssignments.tsx)
H1-5	LOW	Phase timeline chart lacks clear legend when overlaying multiple youth lines
H2: Match Between System & Real World
ID	Sev	Finding
H2-1	MED	Room assignments as abstract grid — no visual dorm map matching physical layout
H2-2	MED	"Start Menu" taskbar metaphor is unconventional for web apps (StartMenu.tsx, Taskbar.tsx)
H2-3	LOW	Domain terms (phases, RED LEVEL, SIR severity) not explained in-app
H3: User Control & Freedom
ID	Sev	Finding
H3-1	HIGH	No undo for destructive actions — deletes are confirmed but irreversible
H3-2	MED	Writeup status transitions are one-way (can't revert Submitted → Draft)
H3-3	MED	Tab close destroys unsaved form state — no "unsaved changes" warning (TabContext.tsx)
H4: Consistency & Standards
ID	Sev	Finding
H4-1	MED	Forms mix manual useState validation and react-hook-form — inconsistent error behavior
H4-2	MED	Snackbar notifications reimplemented per-page — no centralized toast system
H4-3	LOW	Date format inconsistency (relative vs absolute) across views
H5: Error Prevention
ID	Sev	Finding
H5-1	HIGH	Spreadsheet has no cell locking — concurrent edits cause silent data loss (last-write-wins) (SpreadsheetView.tsx)
H5-2	MED	PDF upload and Excel upload format requirements not documented in UI
H5-3	LOW	Room reassignment doesn't warn about active writeups/notes for that youth
H6: Recognition Rather Than Recall
ID	Sev	Finding
H6-1	MED	Start Menu search is substring-only — must know exact feature name
H6-2	MED	Youth profile requires separate tab — no quick-preview from list
H6-3	LOW	Notes list doesn't show linked entity (youth/staff name) prominently
H7: Flexibility & Efficiency of Use
ID	Sev	Finding
H7-1	HIGH	No keyboard shortcuts for any action — high-frequency tasks require full mouse navigation
H7-2	MED	No bulk operations — can't batch-process writeups, notes, or status changes
H7-3	MED	Filter state not persisted — users re-apply filters every session
H7-4	MED	No "recently opened" or pinned tab quick access
H8: Aesthetic & Minimalist Design
ID	Sev	Finding
H8-1	MED	Writeup form shows all 15+ fields simultaneously — no progressive disclosure or stepper (Writeups.tsx)
H8-2	MED	Youth profile displays 5+ accordion sections at once — information overload (YouthProfile.tsx)
H8-3	LOW	Dashboard shows all 8 categories regardless of user's actual feature usage
H9: Error Recovery
ID	Sev	Finding
H9-1	MED	Raw Pydantic errors shown to users ("field required") — not human-friendly (errorHandler.ts)
H9-2	MED	Validation errors don't scroll to or highlight the specific problem field
H9-3	LOW	Rate limit message provides no retry guidance
H10: Help & Documentation
ID	Sev	Finding
H10-1	HIGH	No onboarding flow — new users see bare dashboard with zero guidance (Dashboard.tsx)
H10-2	MED	No contextual help — no tooltips for domain terms anywhere
H10-3	LOW	File upload features lack in-app format documentation
Accessibility Findings (WCAG 2.1 AA)
ID	Sev	Finding
A11Y-1	CRITICAL	Only 9 ARIA attributes across entire frontend — most interactive elements lack accessible names
A11Y-2	CRITICAL	No skip-to-content links — keyboard users must tab through entire taskbar
A11Y-3	CRITICAL	All IconButtons (edit, delete, close) have no aria-label — screen readers announce "button" only
A11Y-4	HIGH	Status chips rely on color alone — no text/icon for colorblind users
A11Y-5	HIGH	Form errors lack aria-invalid and aria-describedby
A11Y-6	MED	No visible focus indicators beyond browser defaults
A11Y-7	LOW	No high-contrast theme despite 14 theme variants
Mobile / Responsive Findings
ID	Sev	Finding
MOB-1	MED	Data tables have no mobile alternative — horizontal scroll only
MOB-2	MED	Spreadsheet completely unusable on mobile — no touch optimization
MOB-3	MED	Start Menu fixed at 320x520px — doesn't adapt to small screens
Critical User Journey: Case Manager Creates Writeup
Current flow: Dashboard → Start Menu → BMS category → Writeups → "Manual" tab → Fill 15+ fields → Save → Generate PDF = ~4 clicks + long form

Pain points identified:

4 navigation clicks before reaching the form
All fields shown at once (cognitive overload)
Must type youth name from memory (no recent/frequent shortcut)
Form data lost on accidental tab close
No quick-duplicate for repeat offenders
PDF preview unavailable during editing
Prioritized Remediation Backlog
Phase 1 — Critical (Data Loss & Accessibility)

Auto-save writeup drafts to localStorage/sessionStorage
Add unsaved changes warning on tab close
Add aria-label to all IconButtons globally
Add skip-to-content link in CRMLayout.tsx
Add form validation ARIA (aria-invalid, aria-describedby)
Phase 2 — High-Impact UX
6. Keyboard shortcuts for frequent actions (Ctrl+N writeup, Ctrl+K search)
7. Centralize snackbar/toast system (single provider)
8. Progressive disclosure for writeup form (wizard/stepper)
9. Persist filter state to sessionStorage per tab
10. Add color-independent status indicators (icons alongside color chips)

Phase 3 — Efficiency
11. "Recently Opened" section in Start Menu
12. Bulk operations on writeup/note lists
13. Human-friendly error message mapping
14. Contextual tooltips for domain terms
15. First-time user onboarding guide

Phase 4 — Advanced
16. Spreadsheet cell locking / conflict resolution
17. Mobile-responsive table card views
18. High-contrast theme
19. Smart defaults (today's date, recent youth in autocompletes)
20. Saved filter presets

Verification Steps
npx lighthouse http://localhost:3000 --only-categories=accessibility — baseline score
Keyboard-only tab-through: login → dashboard → create writeup — verify all elements reachable
VoiceOver (macOS) test on the writeup creation flow
Resize to 375px width — verify login, dashboard, and writeup list remain usable
Test writeup auto-save by closing tab mid-edit and reopening
Chrome DevTools → Emulate vision deficiencies → Protanopia — verify all status indicators readable
Validate snackbar consistency across 5+ CRUD operations on different pages
Further Considerations
Moderated user testing — This heuristic evaluation identifies likely issues; recommend validating the top 10 findings with 3-5 actual case managers in 30-min task-based sessions (writeup creation + report generation flows).
Analytics instrumentation — No event tracking exists. Adding lightweight usage telemetry (tab opens, form submissions, time-on-task) would shift future UX decisions to data-driven.
Performance budget — Spreadsheet and chart-heavy pages lack virtualization. Establish a budget (<3s load, <100ms interaction) and instrument with Web Vitals before the dataset grows.