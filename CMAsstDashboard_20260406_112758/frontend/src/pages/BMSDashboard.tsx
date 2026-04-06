import React from 'react'
import { useTheme } from '@mui/material/styles'
import {
  Description as DescriptionIcon,
  Warning as WarningIcon,
  Assessment as AssessmentIcon,
} from '@mui/icons-material'
import DashboardHub from '../components/DashboardHub'
import type { DashboardModule } from '../components/DashboardHub'

const BMSDashboard: React.FC = () => {
  const theme = useTheme()

  const modules: DashboardModule[] = [
    { path: '/writeups', label: 'Writeups', icon: <DescriptionIcon sx={{ fontSize: 80 }} />, color: theme.palette.warning.main, description: 'Manage youth writeups' },
    { path: '/writeup-queue', label: 'Writeup Queue', icon: <DescriptionIcon sx={{ fontSize: 80 }} />, color: theme.palette.warning.main, description: 'Pending writeups' },
    { path: '/writeup-analytics', label: 'Writeup Analytics', icon: <AssessmentIcon sx={{ fontSize: 80 }} />, color: theme.palette.warning.dark, description: 'View writeup statistics' },
    { path: '/point-totals', label: 'Point Totals', icon: <AssessmentIcon sx={{ fontSize: 80 }} />, color: theme.palette.error.main, description: 'Youth point summaries' },
    { path: '/sirs', label: 'SIRs', icon: <WarningIcon sx={{ fontSize: 80 }} />, color: theme.palette.error.main, description: 'Serious incident reports' },
  ]

  return <DashboardHub title="Behavior Management System (BMS)" modules={modules} />
}

export default BMSDashboard
