import React from 'react'
import { useTheme } from '@mui/material/styles'
import {
  People as PeopleIcon,
  SupervisedUserCircle as SupervisedUserCircleIcon,
  Business as BusinessIcon,
} from '@mui/icons-material'
import DashboardHub from '../components/DashboardHub'
import type { DashboardModule } from '../components/DashboardHub'

const StaffDashboard: React.FC = () => {
  const theme = useTheme()

  const modules: DashboardModule[] = [
    { path: '/staff', label: 'Staff Management', icon: <PeopleIcon sx={{ fontSize: 80 }} />, color: theme.palette.success.main, description: 'Manage staff members' },
    { path: '/jsw', label: 'Juvenile Services Workers', icon: <SupervisedUserCircleIcon sx={{ fontSize: 80 }} />, color: theme.palette.success.dark, description: 'Manage JSW personnel' },
    { path: '/contractors', label: 'Contractors', icon: <BusinessIcon sx={{ fontSize: 80 }} />, color: theme.palette.info.main, description: 'Manage contractors' },
  ]

  return <DashboardHub title="Staff Management" modules={modules} />
}

export default StaffDashboard
