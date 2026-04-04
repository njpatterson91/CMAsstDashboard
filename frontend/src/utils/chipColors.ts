/**
 * Shared color + icon mappings for Chip/Badge display.
 * Consolidates duplicated switch statements across pages.
 * Icons provide color-independent differentiation (A11Y-4).
 */
import React from 'react'
import EditIcon from '@mui/icons-material/Edit'
import SendIcon from '@mui/icons-material/Send'
import GavelIcon from '@mui/icons-material/Gavel'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import InfoIcon from '@mui/icons-material/Info'
import WarningIcon from '@mui/icons-material/Warning'
import ErrorIcon from '@mui/icons-material/Error'
import ReportProblemIcon from '@mui/icons-material/ReportProblem'
import PendingIcon from '@mui/icons-material/Pending'
import LowPriorityIcon from '@mui/icons-material/LowPriority'
import PriorityHighIcon from '@mui/icons-material/PriorityHigh'

type ChipColor = 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'

interface ChipMapping {
  color: ChipColor
  icon?: React.ReactElement
}

export function getSeverityColor(severity?: string): ChipColor {
  return getSeverityMapping(severity).color
}

export function getSeverityMapping(severity?: string): ChipMapping {
  switch (severity) {
    case 'Low': return { color: 'success', icon: React.createElement(InfoIcon, { fontSize: 'small' }) }
    case 'Medium': return { color: 'warning', icon: React.createElement(WarningIcon, { fontSize: 'small' }) }
    case 'High': return { color: 'error', icon: React.createElement(ErrorIcon, { fontSize: 'small' }) }
    default: return { color: 'default' }
  }
}

export function getStatusColor(status?: string): ChipColor {
  return getStatusMapping(status).color
}

export function getStatusMapping(status?: string): ChipMapping {
  switch (status) {
    case 'Open': return { color: 'error', icon: React.createElement(ReportProblemIcon, { fontSize: 'small' }) }
    case 'In Progress': return { color: 'warning', icon: React.createElement(PendingIcon, { fontSize: 'small' }) }
    case 'Closed': return { color: 'success', icon: React.createElement(CheckCircleIcon, { fontSize: 'small' }) }
    default: return { color: 'default' }
  }
}

export function getPriorityColor(priority?: string): ChipColor {
  return getPriorityMapping(priority).color
}

export function getPriorityMapping(priority?: string): ChipMapping {
  switch (priority) {
    case 'urgent': return { color: 'error', icon: React.createElement(PriorityHighIcon, { fontSize: 'small' }) }
    case 'high': return { color: 'warning', icon: React.createElement(WarningIcon, { fontSize: 'small' }) }
    case 'normal': return { color: 'primary', icon: React.createElement(InfoIcon, { fontSize: 'small' }) }
    case 'low': return { color: 'success', icon: React.createElement(LowPriorityIcon, { fontSize: 'small' }) }
    default: return { color: 'default' }
  }
}

export function getWriteupStatusColor(status?: string): ChipColor {
  return getWriteupStatusMapping(status).color
}

export function getWriteupStatusMapping(status?: string): ChipMapping {
  switch (status) {
    case 'Draft': return { color: 'default', icon: React.createElement(EditIcon, { fontSize: 'small' }) }
    case 'Submitted': return { color: 'info', icon: React.createElement(SendIcon, { fontSize: 'small' }) }
    case 'Pending_Board_Review': return { color: 'warning', icon: React.createElement(GavelIcon, { fontSize: 'small' }) }
    case 'Closed': return { color: 'success', icon: React.createElement(CheckCircleIcon, { fontSize: 'small' }) }
    default: return { color: 'default' }
  }
}
