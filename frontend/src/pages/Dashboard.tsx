import React, { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTheme } from '@mui/material/styles'
import {
  Grid,
  Card,
  CardActionArea,
  Typography,
  Box,
  Divider,
} from '@mui/material'
import {
  Person as PersonIcon,
  People as PeopleIcon,
  Description as DescriptionIcon,
  Event as EventIcon,
  Home as HomeIcon,
  Warning as WarningIcon,
  Assessment as AssessmentIcon,
  Business as BusinessIcon,
  CheckCircle as CheckCircleIcon,
  Psychology as PsychologyIcon,
  SupervisedUserCircle as SupervisedUserCircleIcon,
  FamilyRestroom as FamilyRestroomIcon,
  Build as BuildIcon,
  Settings as SettingsIcon,
  CalendarToday as CalendarIcon,
} from '@mui/icons-material'
import { AuthContext } from '../context/AuthContext'

const Dashboard: React.FC = () => {
  const navigate = useNavigate()
  const authContext = useContext(AuthContext)
  const theme = useTheme()

  if (!authContext) {
    return <div>Error loading auth context</div>
  }

  const categories = [
    { 
      path: '/core-dashboard', 
      label: 'Core', 
      icon: <PersonIcon sx={{ fontSize: 80 }} />, 
      color: theme.palette.primary.main,
      description: 'Youth tracking and dorm assignments'
    },
    { 
      path: '/staff-dashboard', 
      label: 'Staff Management', 
      icon: <SupervisedUserCircleIcon sx={{ fontSize: 80 }} />, 
      color: theme.palette.success.main,
      description: 'Staff, JSW, and contractor management'
    },
    { 
      path: '/bms-dashboard', 
      label: 'BMS', 
      icon: <PsychologyIcon sx={{ fontSize: 80 }} />, 
      color: theme.palette.warning.main,
      description: 'Behavior Management System'
    },
    { 
      path: '/visitation-dashboard', 
      label: 'Visitation', 
      icon: <FamilyRestroomIcon sx={{ fontSize: 80 }} />, 
      color: theme.palette.secondary.main,
      description: 'Visitor approvals and visitations'
    },
    { 
      path: '/tools-dashboard', 
      label: 'Tools', 
      icon: <BuildIcon sx={{ fontSize: 80 }} />, 
      color: theme.palette.primary.dark,
      description: 'Audit and administration tools'
    },
    { 
      path: '/notes', 
      label: 'Planner', 
      icon: <CalendarIcon sx={{ fontSize: 80 }} />, 
      color: theme.palette.info.main,
      description: 'Notes, reminders, and agenda scheduling'
    },
  ]

  return (
    <Box>
      <Typography variant="h4" component="h1" sx={{ mb: 4, fontWeight: 600 }}>
        Welcome to CM Assistant Dashboard
      </Typography>

      <Grid container spacing={3}>
        {categories.map((category) => (
          <Grid item xs={12} sm={6} md={4} key={category.path}>
            <Card
              sx={{
                height: '100%',
                transition: 'all 0.3s ease',
                '&:hover': {
                  boxShadow: 8,
                  transform: 'translateY(-6px)',
                },
              }}
            >
              <CardActionArea
                onClick={() => navigate(category.path)}
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  padding: 5,
                  minHeight: 220,
                }}
              >
                <Box
                  sx={{
                    color: category.color,
                    mb: 2,
                    display: 'flex',
                    justifyContent: 'center',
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
                  }}
                >
                  {category.label}
                </Typography>
                <Typography 
                  variant="body2" 
                  color="text.secondary"
                  sx={{ 
                    textAlign: 'center',
                  }}
                >
                  {category.description}
                </Typography>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  )
}

export default Dashboard
