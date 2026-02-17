import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useTheme } from '@mui/material/styles'
import {
  Grid,
  Card,
  CardActionArea,
  Typography,
  Box,
  Button,
} from '@mui/material'
import {
  Build as BuildIcon,
  Settings as SettingsIcon,
  ArrowBack as ArrowBackIcon,
} from '@mui/icons-material'

const ToolsDashboard: React.FC = () => {
  const navigate = useNavigate()
  const theme = useTheme()

  const modules = [
    { path: '/audit', label: 'Audit Tool', icon: <BuildIcon sx={{ fontSize: 80 }} />, color: theme.palette.primary.dark, description: 'Youth audit and reporting' },
    { path: '/admin', label: 'Admin Panel', icon: <SettingsIcon sx={{ fontSize: 80 }} />, color: theme.palette.grey[700], description: 'System administration' },
  ]

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/')}
          sx={{ mr: 2 }}
        >
          Back to Dashboard
        </Button>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
          Tools & Administration
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {modules.map((module) => (
          <Grid item xs={12} sm={6} md={4} key={module.path}>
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
                onClick={() => navigate(module.path)}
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
                    color: module.color,
                    mb: 2,
                    display: 'flex',
                    justifyContent: 'center',
                  }}
                >
                  {module.icon}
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
                  {module.label}
                </Typography>
                <Typography 
                  variant="body2" 
                  color="text.secondary"
                  sx={{ 
                    textAlign: 'center',
                  }}
                >
                  {module.description}
                </Typography>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  )
}

export default ToolsDashboard
