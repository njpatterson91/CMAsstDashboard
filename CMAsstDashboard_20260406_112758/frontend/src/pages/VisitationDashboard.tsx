import React from 'react'
import { useTheme } from '@mui/material/styles'
import {
  CheckCircle as CheckCircleIcon,
  Event as EventIcon,
} from '@mui/icons-material'
import DashboardHub from '../components/DashboardHub'
import type { DashboardModule } from '../components/DashboardHub'

const VisitationDashboard: React.FC = () => {
  const theme = useTheme()

  const modules: DashboardModule[] = [
    { path: '/pending-approval', label: 'Pending Approval', icon: <CheckCircleIcon sx={{ fontSize: 80 }} />, color: theme.palette.warning.main, description: 'Approve pending visitors' },
    { path: '/approved-visitors', label: 'Approved Visitors', icon: <CheckCircleIcon sx={{ fontSize: 80 }} />, color: theme.palette.secondary.light, description: 'Manage approved visitors' },
    { path: '/visitations', label: 'Visitations', icon: <EventIcon sx={{ fontSize: 80 }} />, color: theme.palette.secondary.main, description: 'Track visitation logs' },
  ]

  return <DashboardHub title="Visitation Management" modules={modules} />
}

export default VisitationDashboard
