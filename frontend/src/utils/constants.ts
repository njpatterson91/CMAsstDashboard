/**
 * Shared constants for the CMAsstDashboard frontend.
 * Single source of truth for status values, dorm names, and other enums.
 */

// ── Writeup Statuses ────────────────────────────────────────

export const WRITEUP_STATUSES = [
  'Draft',
  'Submitted',
  'Pending_Board_Review',
  'Deferred_Missing_PDF',
  'Closed',
] as const

export type WriteupStatus = (typeof WRITEUP_STATUSES)[number]

/** Human-readable labels for writeup status values */
export const WRITEUP_STATUS_LABELS: Record<WriteupStatus, string> = {
  Draft: 'Draft',
  Submitted: 'Submitted',
  Pending_Board_Review: 'Pending Board Review',
  Deferred_Missing_PDF: 'Deferred - Missing PDF',
  Closed: 'Closed',
}


// ── Youth Statuses ──────────────────────────────────────────

export const YOUTH_STATUS = {
  ACTIVE: 0,
  DISMISSED: 1,
} as const

export const YOUTH_STATUS_LABELS: Record<number, string> = {
  [YOUTH_STATUS.ACTIVE]: 'Active',
  [YOUTH_STATUS.DISMISSED]: 'Dismissed',
}


// ── Dorms ───────────────────────────────────────────────────

export const DORMS = ['Alpha', 'Bravo', 'Charlie', 'Delta'] as const
export type DormName = (typeof DORMS)[number]

export const DORM_COLORS: Record<DormName, string> = {
  Alpha: '#2e7d32',
  Bravo: '#1976d2',
  Charlie: '#d32f2f',
  Delta: '#f57c00',
}

export const PODS = [1, 2, 3, 4] as const


// ── Security Levels ─────────────────────────────────────────

export const SECURITY_LEVELS = ['Hardware Secure', 'Staff Secure'] as const
export type SecurityLevel = (typeof SECURITY_LEVELS)[number]
