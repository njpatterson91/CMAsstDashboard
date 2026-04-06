import React from 'react'
import {
  Grid,
  Card,
  CardActionArea,
  Typography,
  Box,
} from '@mui/material'
import { useOpenPage } from '../hooks/useOpenPage'

export interface DashboardModule {
  path: string
  label: string
  icon: React.ReactNode
  color: string
  description: string
}

interface DashboardHubProps {
  title: string
  modules: DashboardModule[]
}

const DashboardHub: React.FC<DashboardHubProps> = ({
  title,
  modules,
}) => {
  const { navigateToPath } = useOpenPage()

  return (
    <Box>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 600, mb: 4 }}>
        {title}
      </Typography>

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
                onClick={() => navigateToPath(module.path)}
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

export default DashboardHub
