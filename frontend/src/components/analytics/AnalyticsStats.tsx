import React from 'react'
import { Grid, Paper, Typography, Box } from '@mui/material'
import {
  Assessment as AssessmentIcon,
  TrendingUp as TrendingUpIcon,
  People as PeopleIcon,
} from '@mui/icons-material'

interface AnalyticsStatsProps {
  totalWriteups: number
  avgPerMonth: number
  uniqueYouths: number
}

export const AnalyticsStats: React.FC<AnalyticsStatsProps> = ({
  totalWriteups,
  avgPerMonth,
  uniqueYouths,
}) => {
  return (
    <Grid container spacing={2} sx={{ mb: 3 }}>
      <Grid item xs={12} sm={4}>
        <Paper
          sx={{
            p: 3,
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
          }}
        >
          <AssessmentIcon sx={{ fontSize: 48 }} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
              {totalWriteups}
            </Typography>
            <Typography variant="body2">Total Writeups</Typography>
          </Box>
        </Paper>
      </Grid>
      <Grid item xs={12} sm={4}>
        <Paper
          sx={{
            p: 3,
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            color: 'white',
          }}
        >
          <TrendingUpIcon sx={{ fontSize: 48 }} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
              {avgPerMonth.toFixed(1)}
            </Typography>
            <Typography variant="body2">Avg per Month</Typography>
          </Box>
        </Paper>
      </Grid>
      <Grid item xs={12} sm={4}>
        <Paper
          sx={{
            p: 3,
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            color: 'white',
          }}
        >
          <PeopleIcon sx={{ fontSize: 48 }} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
              {uniqueYouths}
            </Typography>
            <Typography variant="body2">Unique Youth</Typography>
          </Box>
        </Paper>
      </Grid>
    </Grid>
  )
}
