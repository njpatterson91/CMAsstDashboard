import React from 'react'
import {
  Grid,
  Paper,
  FormControl,
  FormLabel,
  Select,
  MenuItem,
  TextField,
  ToggleButtonGroup,
  ToggleButton,
} from '@mui/material'
import {
  List as ListIcon,
  CalendarMonth as CalendarIcon,
} from '@mui/icons-material'
import { NOTE_CATEGORIES, NOTE_PRIORITIES, NOTE_STATUSES } from './noteConstants'
import type { NoteCategory, NotePriority, NoteStatus } from '../../types'

export interface NoteFilterState {
  category: NoteCategory | ''
  priority: NotePriority | ''
  status: NoteStatus | ''
  search: string
}

interface NoteFiltersProps {
  filters: NoteFilterState
  onChange: (filters: NoteFilterState) => void
  viewMode?: 'list' | 'calendar'
  onViewModeChange?: (mode: 'list' | 'calendar') => void
  showViewToggle?: boolean
}

const NoteFilters: React.FC<NoteFiltersProps> = ({
  filters,
  onChange,
  viewMode,
  onViewModeChange,
  showViewToggle = false,
}) => {
  const set = <K extends keyof NoteFilterState>(key: K, val: NoteFilterState[K]) =>
    onChange({ ...filters, [key]: val })

  return (
    <Paper sx={{ p: 2, mb: 3 }}>
      <Grid container spacing={2} alignItems="center">
        <Grid item xs={12} sm={showViewToggle ? 2.5 : 3}>
          <TextField
            fullWidth
            size="small"
            label="Search"
            value={filters.search}
            onChange={(e) => set('search', e.target.value)}
          />
        </Grid>
        <Grid item xs={12} sm={showViewToggle ? 2.5 : 3}>
          <FormControl fullWidth size="small">
            <FormLabel sx={{ mb: 0.5 }}>Category</FormLabel>
            <Select
              value={filters.category}
              onChange={(e) => set('category', e.target.value as NoteCategory | '')}
              displayEmpty
            >
              <MenuItem value="">All Categories</MenuItem>
              {NOTE_CATEGORIES.map((c) => (
                <MenuItem key={c.value} value={c.value}>{c.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={showViewToggle ? 2 : 3}>
          <FormControl fullWidth size="small">
            <FormLabel sx={{ mb: 0.5 }}>Priority</FormLabel>
            <Select
              value={filters.priority}
              onChange={(e) => set('priority', e.target.value as NotePriority | '')}
              displayEmpty
            >
              <MenuItem value="">All Priorities</MenuItem>
              {NOTE_PRIORITIES.map((p) => (
                <MenuItem key={p.value} value={p.value}>{p.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={showViewToggle ? 2 : 3}>
          <FormControl fullWidth size="small">
            <FormLabel sx={{ mb: 0.5 }}>Status</FormLabel>
            <Select
              value={filters.status}
              onChange={(e) => set('status', e.target.value as NoteStatus | '')}
            >
              <MenuItem value="">All</MenuItem>
              {NOTE_STATUSES.map((s) => (
                <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        {showViewToggle && onViewModeChange && (
          <Grid item xs={12} sm={3}>
            <FormLabel sx={{ mb: 0.5 }}>View</FormLabel>
            <ToggleButtonGroup
              value={viewMode}
              exclusive
              onChange={(_, val) => val && onViewModeChange(val)}
              fullWidth
              size="small"
            >
              <ToggleButton value="list">
                <ListIcon sx={{ mr: 1 }} /> List
              </ToggleButton>
              <ToggleButton value="calendar">
                <CalendarIcon sx={{ mr: 1 }} /> Calendar
              </ToggleButton>
            </ToggleButtonGroup>
          </Grid>
        )}
      </Grid>
    </Paper>
  )
}

export default NoteFilters
