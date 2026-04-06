import { lazy, ComponentType } from 'react'
import DashboardIcon from '@mui/icons-material/Dashboard'
import PersonIcon from '@mui/icons-material/Person'
import PeopleIcon from '@mui/icons-material/People'
import DescriptionIcon from '@mui/icons-material/Description'
import EventIcon from '@mui/icons-material/Event'
import HomeIcon from '@mui/icons-material/Home'
import WarningIcon from '@mui/icons-material/Warning'
import AssessmentIcon from '@mui/icons-material/Assessment'
import BusinessIcon from '@mui/icons-material/Business'
import SettingsIcon from '@mui/icons-material/Settings'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import BuildIcon from '@mui/icons-material/Build'
import EditNoteIcon from '@mui/icons-material/EditNote'
import TimelineIcon from '@mui/icons-material/Timeline'
import SummarizeIcon from '@mui/icons-material/Summarize'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import AccountTreeIcon from '@mui/icons-material/AccountTree'
import FolderOpenIcon from '@mui/icons-material/FolderOpen'
import PsychologyIcon from '@mui/icons-material/Psychology'
import SupervisedUserCircleIcon from '@mui/icons-material/SupervisedUserCircle'
import FamilyRestroomIcon from '@mui/icons-material/FamilyRestroom'
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart'
import CelebrationIcon from '@mui/icons-material/Celebration'
import StarIcon from '@mui/icons-material/Star'
import ListAltIcon from '@mui/icons-material/ListAlt'
import GridOnIcon from '@mui/icons-material/GridOn'
import CountertopsIcon from '@mui/icons-material/Countertops'
import ViewColumnIcon from '@mui/icons-material/ViewColumn'
import MenuBookIcon from '@mui/icons-material/MenuBook'
import type { SvgIconComponent } from '@mui/icons-material'

export type TabCategory =
  | 'Dashboard'
  | 'Youth'
  | 'Staff'
  | 'BMS'
  | 'Visitation'
  | 'Reports'
  | 'Tools'
  | 'Admin'

export interface TabRegistryEntry {
  /** Unique component key — used as the default tab id */
  key: string
  /** Display label for the tab and start menu */
  label: string
  /** MUI icon component (not an element — a component reference) */
  icon: SvgIconComponent
  /** Route path (used for deep linking / history state) */
  path: string
  /** Lazy-loaded component */
  component: React.LazyExoticComponent<ComponentType<any>>
  /** Feature key for access control (omit = always visible) */
  featureKey?: string
  /** Category grouping for the Start Menu */
  category: TabCategory
  /** Whether this tab accepts URL params (e.g. YouthProfile) */
  parameterized?: boolean
  /** Whether this is a hub/dashboard that the start menu category header can open */
  isCategoryHub?: boolean
}

// Lazy-loaded page components
const Dashboard = lazy(() => import('../pages/Dashboard'))
const CoreDashboard = lazy(() => import('../pages/CoreDashboard'))
const StaffDashboard = lazy(() => import('../pages/StaffDashboard'))
const BMSDashboard = lazy(() => import('../pages/BMSDashboard'))
const VisitationDashboard = lazy(() => import('../pages/VisitationDashboard'))
const ToolsDashboard = lazy(() => import('../pages/ToolsDashboard'))
const ReportsDashboard = lazy(() => import('../pages/ReportsDashboard'))
const WriteupReport = lazy(() => import('../pages/WriteupReport'))
const CommissaryReport = lazy(() => import('../pages/CommissaryReport'))
const WackyWednesdayReport = lazy(() => import('../pages/WackyWednesdayReport'))
const Phase5Report = lazy(() => import('../pages/Phase5Report'))
const YouthRosterReport = lazy(() => import('../pages/YouthRosterReport'))
const DailyHeadcountReport = lazy(() => import('../pages/DailyHeadcountReport'))
const CMYouthDetailReport = lazy(() => import('../pages/CMYouthDetailReport'))
const PendingApproval = lazy(() => import('../pages/PendingApproval'))
const YouthTracking = lazy(() => import('../pages/YouthTracking'))
const YouthProfile = lazy(() => import('../pages/YouthProfile'))
const StaffManagement = lazy(() => import('../pages/StaffManagement'))
const JSWManagement = lazy(() => import('../pages/JSWManagement'))
const ContractorManagement = lazy(() => import('../pages/ContractorManagement'))
const CaseloadManager = lazy(() => import('../pages/CaseloadManager'))
const Writeups = lazy(() => import('../pages/Writeups'))
const WriteupAnalytics = lazy(() => import('../pages/WriteupAnalytics'))
const WriteupQueue = lazy(() => import('../pages/WriteupQueue'))
const DboardUpload = lazy(() => import('../pages/DboardUpload'))
const PointTotals = lazy(() => import('../pages/PointTotals'))
const Visitations = lazy(() => import('../pages/Visitations'))
const ApprovedVisitors = lazy(() => import('../pages/ApprovedVisitors'))
const DormAssignments = lazy(() => import('../pages/DormAssignments'))
const SIRs = lazy(() => import('../pages/SIRs'))
const AuditTool = lazy(() => import('../pages/AuditTool'))
const Notes = lazy(() => import('../pages/Notes'))
const AdminPanel = lazy(() => import('../pages/AdminPanel'))
const PhaseTimeline = lazy(() => import('../pages/PhaseTimeline'))
const FilePathTree = lazy(() => import('../pages/FilePathTree'))
const FolderViewer = lazy(() => import('../pages/FolderViewer'))
const Spreadsheets = lazy(() => import('../pages/Spreadsheets'))
const SpreadsheetView = lazy(() => import('../pages/SpreadsheetView'))
const KnowledgeBase = lazy(() => import('../pages/KnowledgeBase'))
const KnowledgeBaseArticleEditor = lazy(() => import('../pages/KnowledgeBaseArticleEditor'))
const KnowledgeBaseArticleView = lazy(() => import('../pages/KnowledgeBaseArticleView'))

/** Complete tab registry — single source of truth for all openable pages */
export const tabRegistry: TabRegistryEntry[] = [
  // ── Dashboard ──────────────────────────────────────────────
  { key: 'dashboard', label: 'Dashboard', icon: DashboardIcon, path: '/', component: Dashboard, featureKey: 'dashboard', category: 'Dashboard' },

  // ── Youth ──────────────────────────────────────────────────
  { key: 'core-dashboard', label: 'Youth Hub', icon: DashboardIcon, path: '/core-dashboard', component: CoreDashboard, featureKey: 'dashboard', category: 'Youth', isCategoryHub: true },
  { key: 'youth-tracking', label: 'Youth Tracking', icon: PersonIcon, path: '/youth', component: YouthTracking, featureKey: 'youth', category: 'Youth' },
  { key: 'youth-profile', label: 'Youth Profile', icon: PersonIcon, path: '/youth/:id/profile', component: YouthProfile, featureKey: 'youth', category: 'Youth', parameterized: true },
  { key: 'dorm-assignments', label: 'Dorm Assignments', icon: HomeIcon, path: '/dorm-assignments', component: DormAssignments, featureKey: 'dorm_assignments', category: 'Youth' },
  { key: 'phase-timeline', label: 'Phase Timeline', icon: TimelineIcon, path: '/phase-timeline', component: PhaseTimeline, featureKey: 'phase_timeline', category: 'Youth' },
  { key: 'folder-viewer', label: 'Folder Viewer', icon: FolderOpenIcon, path: '/tools/folder-viewer', component: FolderViewer, category: 'Youth' },

  // ── Staff ──────────────────────────────────────────────────
  { key: 'staff-dashboard', label: 'Staff Hub', icon: SupervisedUserCircleIcon, path: '/staff-dashboard', component: StaffDashboard, featureKey: 'staff', category: 'Staff', isCategoryHub: true },
  { key: 'staff-management', label: 'Staff Management', icon: PeopleIcon, path: '/staff', component: StaffManagement, featureKey: 'staff', category: 'Staff' },
  { key: 'jsw-management', label: 'JSW', icon: PeopleIcon, path: '/jsw', component: JSWManagement, featureKey: 'jsw', category: 'Staff' },
  { key: 'contractor-management', label: 'Contractors', icon: BusinessIcon, path: '/contractors', component: ContractorManagement, featureKey: 'contractors', category: 'Staff' },
  { key: 'caseload-manager', label: 'Caseload Manager', icon: ViewColumnIcon, path: '/caseload-manager', component: CaseloadManager, featureKey: 'staff', category: 'Staff' },

  // ── BMS ────────────────────────────────────────────────────
  { key: 'bms-dashboard', label: 'BMS Hub', icon: PsychologyIcon, path: '/bms-dashboard', component: BMSDashboard, featureKey: 'writeups', category: 'BMS', isCategoryHub: true },
  { key: 'writeups', label: 'Writeups', icon: DescriptionIcon, path: '/writeups', component: Writeups, featureKey: 'writeups', category: 'BMS' },
  { key: 'writeup-queue', label: 'Writeup Queue', icon: DescriptionIcon, path: '/writeup-queue', component: WriteupQueue, featureKey: 'writeup_queue', category: 'BMS' },
  { key: 'dboard-upload', label: 'Dboard Upload', icon: UploadFileIcon, path: '/dboard-upload', component: DboardUpload, featureKey: 'dboard_upload', category: 'BMS' },
  { key: 'writeup-analytics', label: 'Writeup Analytics', icon: AssessmentIcon, path: '/writeup-analytics', component: WriteupAnalytics, featureKey: 'writeup_analytics', category: 'BMS' },
  { key: 'point-totals', label: 'Point Totals', icon: AssessmentIcon, path: '/point-totals', component: PointTotals, featureKey: 'point_totals', category: 'BMS' },
  { key: 'sirs', label: 'SIRs', icon: WarningIcon, path: '/sirs', component: SIRs, featureKey: 'sirs', category: 'BMS' },

  // ── Visitation ─────────────────────────────────────────────
  { key: 'visitation-dashboard', label: 'Visitation Hub', icon: FamilyRestroomIcon, path: '/visitation-dashboard', component: VisitationDashboard, featureKey: 'visitations', category: 'Visitation', isCategoryHub: true },
  { key: 'pending-approval', label: 'Pending Approval', icon: CheckCircleIcon, path: '/pending-approval', component: PendingApproval, featureKey: 'pending_approval', category: 'Visitation' },
  { key: 'approved-visitors', label: 'Approved Visitors', icon: CheckCircleIcon, path: '/approved-visitors', component: ApprovedVisitors, featureKey: 'approved_visitors', category: 'Visitation' },
  { key: 'visitations', label: 'Visitations', icon: EventIcon, path: '/visitations', component: Visitations, featureKey: 'visitations', category: 'Visitation' },

  // ── Reports ────────────────────────────────────────────────
  { key: 'reports-dashboard', label: 'Reports Hub', icon: SummarizeIcon, path: '/reports', component: ReportsDashboard, featureKey: 'reports', category: 'Reports', isCategoryHub: true },
  { key: 'writeup-report', label: 'Writeup Report', icon: DescriptionIcon, path: '/reports/writeups', component: WriteupReport, featureKey: 'reports', category: 'Reports' },
  { key: 'commissary-report', label: 'Commissary Report', icon: ShoppingCartIcon, path: '/reports/commissary', component: CommissaryReport, featureKey: 'reports', category: 'Reports' },
  { key: 'wacky-wednesday-report', label: 'Wacky Wednesday', icon: CelebrationIcon, path: '/reports/wacky-wednesday', component: WackyWednesdayReport, featureKey: 'reports', category: 'Reports' },
  { key: 'phase5-report', label: 'Phase 5 Report', icon: StarIcon, path: '/reports/phase5', component: Phase5Report, featureKey: 'reports', category: 'Reports' },
  { key: 'youth-roster-report', label: 'Youth Roster', icon: ListAltIcon, path: '/reports/youth-roster', component: YouthRosterReport, featureKey: 'reports', category: 'Reports' },
  { key: 'daily-headcount-report', label: 'Daily Headcount', icon: CountertopsIcon, path: '/reports/daily-headcount', component: DailyHeadcountReport, featureKey: 'reports', category: 'Reports' },
  { key: 'cm-youth-detail-report', label: 'CM Youth Detail', icon: AssessmentIcon, path: '/reports/cm-youth-detail', component: CMYouthDetailReport, featureKey: 'reports', category: 'Reports' },

  // ── Tools ──────────────────────────────────────────────────
  { key: 'tools-dashboard', label: 'Tools Hub', icon: BuildIcon, path: '/tools', component: ToolsDashboard, category: 'Tools', isCategoryHub: true },
  { key: 'planner', label: 'Planner', icon: EditNoteIcon, path: '/notes', component: Notes, featureKey: 'notes', category: 'Tools' },
  { key: 'spreadsheets', label: 'Spreadsheets', icon: GridOnIcon, path: '/spreadsheets', component: Spreadsheets, featureKey: 'spreadsheets', category: 'Tools' },
  { key: 'spreadsheet-view', label: 'Spreadsheet', icon: GridOnIcon, path: '/spreadsheets/:id', component: SpreadsheetView, featureKey: 'spreadsheets', category: 'Tools', parameterized: true },
  { key: 'knowledge-base', label: 'Knowledge Base', icon: MenuBookIcon, path: '/knowledge-base', component: KnowledgeBase, featureKey: 'knowledge_base', category: 'Tools' },
  { key: 'kb-article-editor', label: 'Article Editor', icon: MenuBookIcon, path: '/knowledge-base/editor', component: KnowledgeBaseArticleEditor, featureKey: 'knowledge_base', category: 'Tools', parameterized: true },
  { key: 'kb-article-view', label: 'Article', icon: MenuBookIcon, path: '/knowledge-base/:slug', component: KnowledgeBaseArticleView, featureKey: 'knowledge_base', category: 'Tools', parameterized: true },

  // ── Admin ──────────────────────────────────────────────────
  { key: 'admin', label: 'Admin Panel', icon: SettingsIcon, path: '/admin', component: AdminPanel, featureKey: 'admin', category: 'Admin' },
  { key: 'audit-tool', label: 'Audit Tool', icon: BuildIcon, path: '/audit', component: AuditTool, featureKey: 'audit', category: 'Admin' },
  { key: 'file-path-tree', label: 'File Path Tree', icon: AccountTreeIcon, path: '/tools/file-tree', component: FilePathTree, category: 'Admin' },
]

/** Look up a registry entry by componentKey */
export function getRegistryEntry(key: string): TabRegistryEntry | undefined {
  return tabRegistry.find((e) => e.key === key)
}

/** Look up a registry entry by its exact route path */
export function getRegistryEntryByPath(path: string): TabRegistryEntry | undefined {
  return tabRegistry.find((e) => e.path === path)
}

/**
 * Match a URL pathname against all registry paths (including parameterized ones).
 * Returns the matched entry and extracted params, or undefined if no match.
 * Example: matchPath('/youth/42/profile') → { entry, params: { id: '42' } }
 */
export function matchPath(
  urlPath: string,
): { entry: TabRegistryEntry; params: Record<string, string> } | undefined {
  // Normalize: strip trailing slash (but keep '/' as-is)
  const normalized = urlPath === '/' ? '/' : urlPath.replace(/\/+$/, '')

  for (const entry of tabRegistry) {
    const entryPath = entry.path === '/' ? '/' : entry.path.replace(/\/+$/, '')

    if (!entry.parameterized) {
      // Exact match for non-parameterized paths
      if (normalized === entryPath) return { entry, params: {} }
      continue
    }

    // Build regex from parameterized path pattern (e.g. /youth/:id/profile)
    const paramNames: string[] = []
    const regexStr = entryPath.replace(/:([^/]+)/g, (_match, name) => {
      paramNames.push(name)
      return '([^/]+)'
    })
    const regex = new RegExp(`^${regexStr}$`)
    const match = normalized.match(regex)
    if (match) {
      const params: Record<string, string> = {}
      paramNames.forEach((name, i) => {
        params[name] = match[i + 1]
      })
      return { entry, params }
    }
  }
  return undefined
}

/**
 * Build a URL path from a registry entry key and params.
 * Example: buildTabPath('youth-profile', { id: '42' }) → '/youth/42/profile'
 */
export function buildTabPath(key: string, params?: Record<string, string>): string {
  const entry = tabRegistry.find((e) => e.key === key)
  if (!entry) return '/'
  if (!params || !entry.parameterized) return entry.path
  return entry.path.replace(/:([^/]+)/g, (_match, name) => params[name] ?? name)
}

/**
 * Get all registry entries grouped by category, optionally filtered by feature access.
 * Category hubs and parameterized entries are separated out.
 */
export function getMenuCategories(
  hasFeature: (key: string) => boolean,
): Record<TabCategory, TabRegistryEntry[]> {
  const grouped: Record<TabCategory, TabRegistryEntry[]> = {
    Dashboard: [],
    Youth: [],
    Staff: [],
    BMS: [],
    Visitation: [],
    Reports: [],
    Tools: [],
    Admin: [],
  }

  for (const entry of tabRegistry) {
    // Skip parameterized entries (opened programmatically)
    if (entry.parameterized) continue
    // Check feature access
    if (entry.featureKey && !hasFeature(entry.featureKey)) continue
    grouped[entry.category].push(entry)
  }

  return grouped
}

/** Get the categories that have visible entries (for Start Menu rendering) */
export function getVisibleCategories(
  hasFeature: (key: string) => boolean,
): { category: TabCategory; entries: TabRegistryEntry[] }[] {
  const grouped = getMenuCategories(hasFeature)
  return (Object.entries(grouped) as [TabCategory, TabRegistryEntry[]][])
    .filter(([, entries]) => entries.length > 0)
    .map(([category, entries]) => ({ category, entries }))
}

/** Icon mapping for category headers in the Start Menu */
export const categoryIcons: Record<TabCategory, SvgIconComponent> = {
  Dashboard: DashboardIcon,
  Youth: PersonIcon,
  Staff: SupervisedUserCircleIcon,
  BMS: PsychologyIcon,
  Visitation: FamilyRestroomIcon,
  Reports: SummarizeIcon,
  Tools: BuildIcon,
  Admin: SettingsIcon,
}
