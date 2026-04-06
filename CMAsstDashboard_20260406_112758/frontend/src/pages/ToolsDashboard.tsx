import React from 'react'
import { useTheme } from '@mui/material/styles'
import {
  EditNote as PlannerIcon,
  GridOn as SpreadsheetIcon,
  MenuBook as KBIcon,
} from '@mui/icons-material'
import DashboardHub from '../components/DashboardHub'
import type { DashboardModule } from '../components/DashboardHub'

const ToolsDashboard: React.FC = () => {
  const theme = useTheme()

  const modules: DashboardModule[] = [
    { path: '/notes', label: 'Planner', icon: <PlannerIcon sx={{ fontSize: 80 }} />, color: theme.palette.primary.main, description: 'Notes, tasks & calendar' },
    { path: '/spreadsheets', label: 'Spreadsheets', icon: <SpreadsheetIcon sx={{ fontSize: 80 }} />, color: theme.palette.success.main, description: 'Collaborative spreadsheets' },
    { path: '/knowledge-base', label: 'Knowledge Base', icon: <KBIcon sx={{ fontSize: 80 }} />, color: theme.palette.info.main, description: 'Policies, procedures & guides' },
  ]

  return <DashboardHub title="Tools & Resources" modules={modules} />
}

export default ToolsDashboard
