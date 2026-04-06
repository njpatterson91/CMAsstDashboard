import React from 'react'
import { useTheme } from '@mui/material/styles'
import {
  Description as WriteupIcon,
  Event as VisitationIcon,
  ShoppingCart as CommissaryIcon,
  Celebration as WackyIcon,
  EmojiEvents as Phase5Icon,
  ListAlt as RosterIcon,
  Countertops as HeadcountIcon,
  Assessment as CMDetailIcon,
} from '@mui/icons-material'
import DashboardHub from '../components/DashboardHub'
import type { DashboardModule } from '../components/DashboardHub'

const ReportsDashboard: React.FC = () => {
  const theme = useTheme()

  const modules: DashboardModule[] = [
    {
      path: '/reports/writeups',
      label: 'Writeup Report',
      icon: <WriteupIcon sx={{ fontSize: 80 }} />,
      color: theme.palette.error.main,
      description: 'Generate writeup reports by security level and date range',
    },
    {
      path: '/reports/commissary',
      label: 'Commissary Report',
      icon: <CommissaryIcon sx={{ fontSize: 80 }} />,
      color: theme.palette.success.main,
      description: 'Calculate commissary item eligibility based on phase and writeups',
    },
    {
      path: '/reports/wacky-wednesday',
      label: 'Wacky Wednesday',
      icon: <WackyIcon sx={{ fontSize: 80 }} />,
      color: '#ff9800',
      description: 'Check Wacky Wednesday eligibility based on writeup count',
    },
    {
      path: '/reports/phase5',
      label: 'Phase 5 Report',
      icon: <Phase5Icon sx={{ fontSize: 80 }} />,
      color: '#9c27b0',
      description: 'View all youth currently on Phase 5, organized by dorm and pod',
    },
    {
      path: '/reports/youth-roster',
      label: 'Youth Roster',
      icon: <RosterIcon sx={{ fontSize: 80 }} />,
      color: '#0288d1',
      description: 'Download Excel roster of all active youth, separated by Staff Secure and Hardware Secure',
    },
    {
      path: '/reports/daily-headcount',
      label: 'Daily Headcount',
      icon: <HeadcountIcon sx={{ fontSize: 80 }} />,
      color: '#455a64',
      description: 'Headcount by dorm and pod — powered by JsReport (customizable template)',
    },
    {
      path: '/reports/cm-youth-detail',
      label: 'CM Youth Detail',
      icon: <CMDetailIcon sx={{ fontSize: 80 }} />,
      color: '#00695c',
      description: 'Comprehensive report per case manager: writeup details, visitations, and recent phase records for each youth',
    },
    {
      path: '/visitations',
      label: 'Visitation Report',
      icon: <VisitationIcon sx={{ fontSize: 80 }} />,
      color: theme.palette.primary.main,
      description: 'Generate visitation schedule reports (available on Visitation page)',
    },
  ]

  return <DashboardHub title="Reports" modules={modules} />
}

export default ReportsDashboard
