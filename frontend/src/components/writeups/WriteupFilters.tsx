import React from 'react'
import { Box, FormControl, InputLabel, Select, MenuItem, Grid } from '@mui/material'

interface WriteupFiltersProps {
  filterStatus: string
  onStatusChange: (status: string) => void
  filterCategoryType: string
  onCategoryTypeChange: (type: string) => void
}

export const WriteupFilters: React.FC<WriteupFiltersProps> = ({
  filterStatus,
  onStatusChange,
  filterCategoryType,
  onCategoryTypeChange,
}) => {
  return (
    <Box sx={{ mb: 3 }}>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={4}>
          <FormControl fullWidth size="small">
            <InputLabel>Status Filter</InputLabel>
            <Select
              value={filterStatus}
              label="Status Filter"
              onChange={(e) => onStatusChange(e.target.value)}
            >
              <MenuItem value="all">All Statuses</MenuItem>
              <MenuItem value="Draft">Draft</MenuItem>
              <MenuItem value="Submitted">Submitted</MenuItem>
              <MenuItem value="Pending_Board_Review">Pending Board Review</MenuItem>
              <MenuItem value="Closed">Closed</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <FormControl fullWidth size="small">
            <InputLabel>Offense Type</InputLabel>
            <Select
              value={filterCategoryType}
              label="Offense Type"
              onChange={(e) => onCategoryTypeChange(e.target.value)}
            >
              <MenuItem value="">All Types</MenuItem>
              <MenuItem value="Minor Offense">Minor Offense</MenuItem>
              <MenuItem value="Major Offense">Major Offense</MenuItem>
              <MenuItem value="Serious Offense">Serious Offense</MenuItem>
            </Select>
          </FormControl>
        </Grid>
      </Grid>
    </Box>
  )
}
