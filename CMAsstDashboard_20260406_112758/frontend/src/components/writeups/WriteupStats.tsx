import React from 'react'
import { Grid, Paper, Typography } from '@mui/material'
import { Writeup, OffenseCategory } from '../../types'

interface WriteupStatsProps {
  writeups: Writeup[]
  offenseCategories: OffenseCategory[]
}

export const WriteupStats: React.FC<WriteupStatsProps> = ({ writeups, offenseCategories }) => {
  const minorCount = writeups.filter((w) => {
    const cat = offenseCategories.find((c) => c.id === w.offense_category_id)
    return cat?.category_type === 'Minor Offense'
  }).length

  const majorCount = writeups.filter((w) => {
    const cat = offenseCategories.find((c) => c.id === w.offense_category_id)
    return cat?.category_type === 'Major Offense'
  }).length

  const seriousCount = writeups.filter((w) => {
    const cat = offenseCategories.find((c) => c.id === w.offense_category_id)
    return cat?.category_type === 'Serious Offense'
  }).length

  return (
    <Grid container spacing={2} sx={{ mb: 3 }}>
      <Grid item xs={12} sm={6} md={3}>
        <Paper sx={{ p: 2, textAlign: 'center' }}>
          <Typography variant="h6" color="textSecondary">
            Total Writeups
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
            {writeups.length}
          </Typography>
        </Paper>
      </Grid>
      <Grid item xs={12} sm={6} md={3}>
        <Paper sx={{ p: 2, textAlign: 'center' }}>
          <Typography variant="h6" color="textSecondary">
            Minor Offenses
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'info.main' }}>
            {minorCount}
          </Typography>
        </Paper>
      </Grid>
      <Grid item xs={12} sm={6} md={3}>
        <Paper sx={{ p: 2, textAlign: 'center' }}>
          <Typography variant="h6" color="textSecondary">
            Major Offenses
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'warning.main' }}>
            {majorCount}
          </Typography>
        </Paper>
      </Grid>
      <Grid item xs={12} sm={6} md={3}>
        <Paper sx={{ p: 2, textAlign: 'center' }}>
          <Typography variant="h6" color="textSecondary">
            Serious Offenses
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'error.main' }}>
            {seriousCount}
          </Typography>
        </Paper>
      </Grid>
    </Grid>
  )
}
