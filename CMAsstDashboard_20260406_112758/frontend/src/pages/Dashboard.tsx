// Dashboard.tsx - Enhanced with React Query for live stats
// BEFORE: 155 lines (static navigation) | AFTER: ~200 lines (with live data)

import React, { useState, useMemo, useCallback } from 'react'
import { useTheme } from '@mui/material/styles'
import { useOpenPage } from '../hooks/useOpenPage'
import {
  Grid,
  Card,
  CardActionArea,
  Typography,
  Box,
  Badge,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Stepper,
  Step,
  StepLabel,
  IconButton,
  Tooltip,
} from '@mui/material'
import {
  Person as PersonIcon,
  Description as DescriptionIcon,
  Event as EventIcon,
  Home as HomeIcon,
  Assessment as AssessmentIcon,
  SupervisedUserCircle as SupervisedUserCircleIcon,
  FamilyRestroom as FamilyRestroomIcon,
  Build as BuildIcon,
  CalendarToday as CalendarIcon,
  PushPin as PinIcon,
  PushPinOutlined as PinOutlinedIcon,
} from '@mui/icons-material'
import { AuthContext } from '../context/AuthContext'

// React Query hooks for live counts
import { useYouth } from '../hooks/queries/useYouth'
import { useWriteups } from '../hooks/queries/useWriteups'
import { useNotes } from '../hooks/queries/useNotes'

const ONBOARDING_KEY = 'cm_onboarding_done'
const PINNED_KEY = 'cm_pinned_cards'

const TOUR_STEPS = [
  {
    label: 'Navigate with Cards',
    description:
      'Click any card on this dashboard to open its section in a new tab. Badges show live counts — like pending writeups or notes due today.',
  },
  {
    label: 'Use the Tab Bar',
    description:
      'Every page opens as a tab along the top. You can have up to 10 tabs open at once, reorder them, and close ones you\'re done with. Use Ctrl+1–9 to jump between tabs.',
  },
  {
    label: 'Quick Search',
    description:
      'Press Ctrl+K or click the search box in the Start Menu to find any page instantly. The search supports fuzzy matching so you don\'t need exact names.',
  },
]

const Dashboard: React.FC = () => {
  const { navigateToPath } = useOpenPage()
  const authContext = React.useContext(AuthContext)
  const theme = useTheme()

  // Onboarding tour
  const [tourOpen, setTourOpen] = useState(() => !localStorage.getItem(ONBOARDING_KEY))
  const [tourStep, setTourStep] = useState(0)

  const finishTour = () => {
    localStorage.setItem(ONBOARDING_KEY, '1')
    setTourOpen(false)
  }

  // Card pinning
  const [pinnedPaths, setPinnedPaths] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(PINNED_KEY) || '[]')
    } catch {
      return []
    }
  })

  const togglePin = useCallback((path: string) => {
    setPinnedPaths((prev) => {
      const next = prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]
      localStorage.setItem(PINNED_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  // Fetch live counts
  const { data: youth = [] } = useYouth()
  const { data: writeups = [] } = useWriteups()
  const { data: notes = [] } = useNotes()

  if (!authContext) {
    return <div>Error loading auth context</div>
  }

  // Calculate live statistics
  const activeYouthCount = youth.length
  const pendingWriteupsCount = writeups.filter((w) => w.status === 'Pending_Board_Review').length
  const todayNotesCount = notes.filter((n) => {
    const noteDate = new Date(n.start_date).toDateString()
    const today = new Date().toDateString()
    return noteDate === today
  }).length

  const categories = [
    { 
      path: '/youth', 
      label: 'Youth Tracking', 
      icon: <PersonIcon sx={{ fontSize: 80 }} />, 
      color: theme.palette.primary.main,
      description: 'Manage youth records and information',
      badge: activeYouthCount > 0 ? activeYouthCount : undefined,
      featureKey: 'youth',
    },
    { 
      path: '/staff-dashboard', 
      label: 'Staff Management', 
      icon: <SupervisedUserCircleIcon sx={{ fontSize: 80 }} />, 
      color: theme.palette.success.main,
      description: 'Staff, JSW, and contractor management',
      featureKey: 'staff',
    },
    { 
      path: '/writeups', 
      label: 'Writeups', 
      icon: <DescriptionIcon sx={{ fontSize: 80 }} />, 
      color: theme.palette.warning.main,
      description: 'Incident writeups and tracking',
      badge: pendingWriteupsCount > 0 ? pendingWriteupsCount : undefined,
      featureKey: 'writeups',
    },
    { 
      path: '/writeup-analytics', 
      label: 'Analytics', 
      icon: <AssessmentIcon sx={{ fontSize: 80 }} />, 
      color: theme.palette.info.main,
      description: 'Writeup analytics and reporting',
      featureKey: 'writeup_analytics',
    },
    { 
      path: '/visitation-dashboard', 
      label: 'Visitation', 
      icon: <FamilyRestroomIcon sx={{ fontSize: 80 }} />, 
      color: theme.palette.secondary.main,
      description: 'Visitor approvals and visitations',
      featureKey: 'visitations',
    },
    { 
      path: '/notes', 
      label: 'Notes & Planner', 
      icon: <CalendarIcon sx={{ fontSize: 80 }} />, 
      color: theme.palette.info.main,
      description: 'Notes, reminders, and scheduling',
      badge: todayNotesCount > 0 ? todayNotesCount : undefined,
      featureKey: 'notes',
    },
    { 
      path: '/dorm-assignments', 
      label: 'Dorm Assignments', 
      icon: <HomeIcon sx={{ fontSize: 80 }} />, 
      color: theme.palette.primary.dark,
      description: 'Room and dorm management',
      featureKey: 'dorm_assignments',
    },
    { 
      path: '/phase-timeline', 
      label: 'Phase Timeline', 
      icon: <EventIcon sx={{ fontSize: 80 }} />, 
      color: theme.palette.success.dark,
      description: 'Youth phase progression tracking',
      featureKey: 'phase_timeline',
    },
    { 
      path: '/tools', 
      label: 'Tools', 
      icon: <BuildIcon sx={{ fontSize: 80 }} />, 
      color: theme.palette.grey[700],
      description: 'Utilities, reports, and admin',
      featureKey: 'audit',
    },
  ]

  const hasFeature = authContext.hasFeature
  const visibleCategories = categories.filter((c) => hasFeature(c.featureKey))
  const sortedCategories = useMemo(() => {
    return [...visibleCategories].sort((a, b) => {
      const aPin = pinnedPaths.includes(a.path) ? 0 : 1
      const bPin = pinnedPaths.includes(b.path) ? 0 : 1
      return aPin - bPin
    })
  }, [visibleCategories, pinnedPaths])

  return (
    <Box>
      <Typography variant="h4" component="h1" sx={{ mb: 4, fontWeight: 600 }}>
        Welcome to CM Assistant Dashboard
      </Typography>

      <Grid container spacing={3}>
        {sortedCategories.map((category) => {
          const isPinned = pinnedPaths.includes(category.path)
          return (
          <Grid item xs={12} sm={6} md={4} lg={3} key={category.path}>
            <Badge
              badgeContent={category.badge}
              color="error"
              sx={{
                width: '100%',
                '& .MuiBadge-badge': {
                  right: 16,
                  top: 16,
                  fontSize: '1rem',
                  fontWeight: 'bold',
                  height: 28,
                  minWidth: 28,
                },
              }}
            >
              <Card
                sx={{
                  height: 280,
                  width: '100%',
                  position: 'relative',
                  transition: 'all 0.3s ease',
                  border: isPinned ? 2 : 0,
                  borderColor: isPinned ? 'primary.main' : 'transparent',
                  '&:hover': {
                    boxShadow: 8,
                    transform: 'translateY(-6px)',
                  },
                  '&:hover .pin-btn': { opacity: 1 },
                }}
              >
                <Tooltip title={isPinned ? 'Unpin from top' : 'Pin to top'}>
                  <IconButton
                    className="pin-btn"
                    size="small"
                    onClick={(e) => { e.stopPropagation(); togglePin(category.path) }}
                    sx={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      zIndex: 2,
                      opacity: isPinned ? 0.8 : 0,
                      transition: 'opacity 0.2s',
                    }}
                    aria-label={isPinned ? 'Unpin card' : 'Pin card'}
                  >
                    {isPinned ? <PinIcon fontSize="small" color="primary" /> : <PinOutlinedIcon fontSize="small" />}
                  </IconButton>
                </Tooltip>
                <CardActionArea
                  onClick={() => navigateToPath(category.path)}
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    padding: 4,
                  }}
                >
                  <Box
                    sx={{
                      color: category.color,
                      mb: 2,
                      display: 'flex',
                      justifyContent: 'center',
                      height: 80,
                      alignItems: 'center',
                    }}
                  >
                    {category.icon}
                  </Box>
                  <Typography 
                    variant="h5" 
                    component="h2" 
                    sx={{ 
                      fontWeight: 600, 
                      textAlign: 'center',
                      mb: 1,
                      minHeight: 64,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {category.label}
                  </Typography>
                  <Typography 
                    variant="body2" 
                    color="text.secondary"
                    sx={{ 
                      textAlign: 'center',
                      minHeight: 40,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {category.description}
                  </Typography>
                </CardActionArea>
              </Card>
            </Badge>
          </Grid>
          )
        })}
      </Grid>

      {/* Quick Stats Summary */}
      <Box sx={{ mt: 4 }}>
        <Card sx={{ p: 3, backgroundColor: 'background.paper' }}>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
            Quick Overview
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={4}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h3" color="primary" sx={{ fontWeight: 'bold' }}>
                  {activeYouthCount}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Active Youth
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h3" color="warning.main" sx={{ fontWeight: 'bold' }}>
                  {pendingWriteupsCount}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Pending Board Review
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h3" color="info.main" sx={{ fontWeight: 'bold' }}>
                  {todayNotesCount}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Notes Today
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </Card>
      </Box>

      {/* Onboarding Tour Dialog */}
      <Dialog open={tourOpen} maxWidth="sm" fullWidth>
        <DialogTitle>Welcome to CM Assistant Dashboard</DialogTitle>
        <DialogContent>
          <Stepper activeStep={tourStep} alternativeLabel sx={{ mb: 3 }}>
            {TOUR_STEPS.map((s) => (
              <Step key={s.label}>
                <StepLabel>{s.label}</StepLabel>
              </Step>
            ))}
          </Stepper>
          <Typography sx={{ minHeight: 80 }}>{TOUR_STEPS[tourStep].description}</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={finishTour}>Skip</Button>
          <Box sx={{ flex: 1 }} />
          {tourStep > 0 && (
            <Button onClick={() => setTourStep((s) => s - 1)}>Back</Button>
          )}
          {tourStep < TOUR_STEPS.length - 1 ? (
            <Button variant="contained" onClick={() => setTourStep((s) => s + 1)}>Next</Button>
          ) : (
            <Button variant="contained" onClick={finishTour}>Get Started</Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default Dashboard
