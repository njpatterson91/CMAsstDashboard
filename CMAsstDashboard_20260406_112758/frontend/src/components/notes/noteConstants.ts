import type { NoteCategory, NotePriority, NoteStatus } from '../../types'
import React from 'react'
import LowPriorityIcon from '@mui/icons-material/LowPriority'
import InfoIcon from '@mui/icons-material/Info'
import WarningIcon from '@mui/icons-material/Warning'
import PriorityHighIcon from '@mui/icons-material/PriorityHigh'

// ---- Category Definitions ----

export interface CategoryDef {
  value: NoteCategory
  label: string
  color: string
}

export const NOTE_CATEGORIES: CategoryDef[] = [
  { value: 'general', label: 'General', color: 'default' },
  { value: 'case_note', label: 'Case Note', color: 'info' },
  { value: 'incident', label: 'Incident', color: 'error' },
  { value: 'follow_up', label: 'Follow-up', color: 'warning' },
  { value: 'medical', label: 'Medical', color: 'success' },
  { value: 'behavioral', label: 'Behavioral', color: 'secondary' },
  { value: 'task', label: 'Task', color: 'primary' },
  { value: 'meeting', label: 'Meeting', color: 'info' },
  { value: 'quick_note', label: 'Quick Note', color: 'default' },
]

// ---- Priority Definitions ----

export interface PriorityDef {
  value: NotePriority
  label: string
  color: 'default' | 'primary' | 'warning' | 'error'
  icon?: React.ReactElement
}

export const NOTE_PRIORITIES: PriorityDef[] = [
  { value: 'low', label: 'Low', color: 'default', icon: React.createElement(LowPriorityIcon, { fontSize: 'small' }) },
  { value: 'medium', label: 'Medium', color: 'primary', icon: React.createElement(InfoIcon, { fontSize: 'small' }) },
  { value: 'high', label: 'High', color: 'warning', icon: React.createElement(WarningIcon, { fontSize: 'small' }) },
  { value: 'urgent', label: 'Urgent', color: 'error', icon: React.createElement(PriorityHighIcon, { fontSize: 'small' }) },
]

// ---- Status Definitions ----

export interface StatusDef {
  value: NoteStatus
  label: string
  color: 'success' | 'default' | 'error'
}

export const NOTE_STATUSES: StatusDef[] = [
  { value: 'active', label: 'Active', color: 'success' },
  { value: 'completed', label: 'Completed', color: 'default' },
  { value: 'cancelled', label: 'Cancelled', color: 'error' },
]

// ---- Lookup helpers ----

export const getCategoryLabel = (val: string | null | undefined): string =>
  NOTE_CATEGORIES.find((c) => c.value === val)?.label ?? val ?? ''

export const getPriorityColor = (val: string): PriorityDef['color'] =>
  NOTE_PRIORITIES.find((p) => p.value === val)?.color ?? 'default'

export const getPriorityIcon = (val: string): React.ReactElement | undefined =>
  NOTE_PRIORITIES.find((p) => p.value === val)?.icon

export const getPriorityLabel = (val: string): string =>
  NOTE_PRIORITIES.find((p) => p.value === val)?.label ?? val
