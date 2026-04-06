import React from 'react'
import { Box, Grid, FormControl, InputLabel, Select, MenuItem, TextField, Autocomplete } from '@mui/material'

interface AnalyticsFiltersProps {
  filters: {
    startDate: string
    endDate: string
    youthId: number | null
    dorm: string
    pod: string
    offenseCategoryId: number | null
    status: string
    staffId: number | null
  }
  youths: Array<{ id: number; first_name: string; last_name: string }>
  offenseCategories: Array<{ id: number; category_name: string }>
  staff: Array<{ id: number; first_name: string; last_name: string }>
  uniqueDorms: string[]
  uniquePods: number[]
  onFilterChange: (key: string, value: string | number | null) => void
}

export const AnalyticsFilters: React.FC<AnalyticsFiltersProps> = ({
  filters,
  youths,
  offenseCategories,
  staff,
  uniqueDorms,
  uniquePods,
  onFilterChange,
}) => {
  return (
    <Box sx={{ mb: 3 }}>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}>
          <TextField
            fullWidth
            size="small"
            label="Start Date"
            type="date"
            value={filters.startDate}
            onChange={(e) => onFilterChange('startDate', e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <TextField
            fullWidth
            size="small"
            label="End Date"
            type="date"
            value={filters.endDate}
            onChange={(e) => onFilterChange('endDate', e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Autocomplete
            size="small"
            options={youths}
            getOptionLabel={(option) => `${option.first_name} ${option.last_name}`}
            value={youths.find((y) => y.id === filters.youthId) || null}
            onChange={(_, value) => onFilterChange('youthId', value?.id || null)}
            renderInput={(params) => <TextField {...params} label="Youth" />}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <FormControl fullWidth size="small">
            <InputLabel>Dorm</InputLabel>
            <Select
              value={filters.dorm}
              label="Dorm"
              onChange={(e) => onFilterChange('dorm', e.target.value)}
            >
              <MenuItem value="all">All Dorms</MenuItem>
              {uniqueDorms.map((dorm) => (
                <MenuItem key={dorm} value={dorm}>
                  {dorm}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <FormControl fullWidth size="small">
            <InputLabel>Pod</InputLabel>
            <Select
              value={filters.pod}
              label="Pod"
              onChange={(e) => onFilterChange('pod', e.target.value)}
            >
              <MenuItem value="all">All Pods</MenuItem>
              {uniquePods.map((pod) => (
                <MenuItem key={pod} value={pod.toString()}>
                  Pod {pod}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Autocomplete
            size="small"
            options={offenseCategories}
            getOptionLabel={(option) => option.category_name}
            value={offenseCategories.find((c) => c.id === filters.offenseCategoryId) || null}
            onChange={(_, value) => onFilterChange('offenseCategoryId', value?.id || null)}
            renderInput={(params) => <TextField {...params} label="Offense Category" />}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <FormControl fullWidth size="small">
            <InputLabel>Status</InputLabel>
            <Select
              value={filters.status}
              label="Status"
              onChange={(e) => onFilterChange('status', e.target.value)}
            >
              <MenuItem value="all">All Statuses</MenuItem>
              <MenuItem value="Draft">Draft</MenuItem>
              <MenuItem value="Submitted">Submitted</MenuItem>
              <MenuItem value="Pending_Board_Review">Pending Board Review</MenuItem>
              <MenuItem value="Closed">Closed</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Autocomplete
            size="small"
            options={staff}
            getOptionLabel={(option) => `${option.first_name} ${option.last_name}`}
            value={staff.find((s) => s.id === filters.staffId) || null}
            onChange={(_, value) => onFilterChange('staffId', value?.id || null)}
            renderInput={(params) => <TextField {...params} label="Issuing Staff" />}
          />
        </Grid>
      </Grid>
    </Box>
  )
}
