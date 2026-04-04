import React from 'react'
import { useTheme } from '@mui/material/styles'
import {
  Person as PersonIcon,
  Home as HomeIcon,
  Timeline as TimelineIcon,
  FolderOpen as FolderIcon,
} from '@mui/icons-material'
import DashboardHub from '../components/DashboardHub'
import type { DashboardModule } from '../components/DashboardHub'

const CoreDashboard: React.FC = () => {
  const theme = useTheme()

  const modules: DashboardModule[] = [
    { path: '/youth', label: 'Youth Tracking', icon: <PersonIcon sx={{ fontSize: 80 }} />, color: theme.palette.primary.main, description: 'Manage youth records' },
    { path: '/dorm-assignments', label: 'Dorm Assignments', icon: <HomeIcon sx={{ fontSize: 80 }} />, color: theme.palette.info.dark, description: 'Manage room assignments' },
    { path: '/phase-timeline', label: 'Phase Timeline', icon: <TimelineIcon sx={{ fontSize: 80 }} />, color: theme.palette.success.main, description: 'Track phase progression' },
    { path: '/tools/folder-viewer', label: 'Folder Viewer', icon: <FolderIcon sx={{ fontSize: 80 }} />, color: theme.palette.warning.main, description: 'Youth folder snapshots' },
  ]

  return <DashboardHub title="Youth Management" modules={modules} />
}

export default CoreDashboard
