import React, { useState, useEffect, useContext } from 'react'
import {
  Box,
  Typography,
  Button,
  Paper,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Select,
  MenuItem,
  FormControl,
  FormLabel,
  Chip,
  IconButton,
  Card,
  CardContent,
  CardActions,
  Checkbox,
  FormControlLabel,
  Autocomplete,
  ToggleButtonGroup,
  ToggleButton,
} from '@mui/material'
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  CheckCircle as CompleteIcon,
  CalendarMonth as CalendarIcon,
  List as ListIcon,
  Alarm as ReminderIcon,
  Repeat as RepeatIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from '@mui/icons-material'
import { apiClient } from '../services/api'
import { AuthContext } from '../context/AuthContext'

interface Note {
  id: number
  title: string
  content: string | null
  start_date: string
  end_date: string | null
  all_day: boolean
  is_recurring: boolean
  recurrence_pattern: string | null
  recurrence_interval: number
  recurrence_end_date: string | null
  recurrence_days_of_week: string | null
  has_reminder: boolean
  reminder_minutes_before: number | null
  category: string | null
  priority: string
  assigned_to_staff_id: number | null
  assigned_to_youth_id: number | null
  status: string
  is_completed: boolean
  completed_at: string | null
  created_by_id: number
  created_at: string
  updated_at: string
  created_by?: { id: number; first_name: string; last_name: string }
  assigned_to_staff?: { id: number; first_name: string; last_name: string }
  assigned_to_youth?: { id: number; first_name: string; last_name: string }
}

interface Staff {
  id: number
  first_name: string
  last_name: string
}

interface Youth {
  id: number
  first_name: string
  last_name: string
}

const Notes: React.FC = () => {
  const authContext = useContext(AuthContext)
  const [notes, setNotes] = useState<Note[]>([])
  const [staff, setStaff] = useState<Staff[]>([])
  const [youths, setYouths] = useState<Youth[]>([])
  const [loading, setLoading] = useState(false)
  const [openDialog, setOpenDialog] = useState(false)
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list')
  const [filterCategory, setFilterCategory] = useState<string>('')
  const [filterPriority, setFilterPriority] = useState<string>('')
  const [filterStatus, setFilterStatus] = useState<string>('active')
  const [currentDate, setCurrentDate] = useState(new Date())

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    start_date: new Date().toISOString().slice(0, 16),
    end_date: '',
    all_day: false,
    is_recurring: false,
    recurrence_pattern: 'daily',
    recurrence_interval: 1,
    recurrence_end_date: '',
    recurrence_days_of_week: '',
    has_reminder: false,
    reminder_minutes_before: 15,
    category: '',
    priority: 'medium',
    assigned_to_staff_id: null as number | null,
    assigned_to_youth_id: null as number | null,
    status: 'active',
  })

  const categories = ['Meeting', 'Task', 'Appointment', 'Follow-up', 'Deadline', 'Personal', 'Other']
  const priorities = [
    { value: 'low', label: 'Low', color: 'default' },
    { value: 'medium', label: 'Medium', color: 'primary' },
    { value: 'high', label: 'High', color: 'warning' },
    { value: 'urgent', label: 'Urgent', color: 'error' },
  ]

  useEffect(() => {
    loadData()
  }, [filterCategory, filterPriority, filterStatus])

  const loadData = async () => {
    setLoading(true)
    try {
      const [notesRes, staffRes, youthsRes] = await Promise.all([
        apiClient.get('/notes/', {
          params: {
            category: filterCategory || undefined,
            priority: filterPriority || undefined,
            status: filterStatus || undefined,
          },
        }),
        apiClient.get('/staff/'),
        apiClient.get('/youth/'),
      ])
      setNotes(notesRes.data)
      setStaff(staffRes.data)
      setYouths(youthsRes.data)
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenDialog = (note?: Note) => {
    if (note) {
      setEditingNote(note)
      setFormData({
        title: note.title,
        content: note.content || '',
        start_date: new Date(note.start_date).toISOString().slice(0, 16),
        end_date: note.end_date ? new Date(note.end_date).toISOString().slice(0, 16) : '',
        all_day: note.all_day,
        is_recurring: note.is_recurring,
        recurrence_pattern: note.recurrence_pattern || 'daily',
        recurrence_interval: note.recurrence_interval,
        recurrence_end_date: note.recurrence_end_date ? new Date(note.recurrence_end_date).toISOString().slice(0, 16) : '',
        recurrence_days_of_week: note.recurrence_days_of_week || '',
        has_reminder: note.has_reminder,
        reminder_minutes_before: note.reminder_minutes_before || 15,
        category: note.category || '',
        priority: note.priority,
        assigned_to_staff_id: note.assigned_to_staff_id,
        assigned_to_youth_id: note.assigned_to_youth_id,
        status: note.status,
      })
    } else {
      setEditingNote(null)
      setFormData({
        title: '',
        content: '',
        start_date: new Date().toISOString().slice(0, 16),
        end_date: '',
        all_day: false,
        is_recurring: false,
        recurrence_pattern: 'daily',
        recurrence_interval: 1,
        recurrence_end_date: '',
        recurrence_days_of_week: '',
        has_reminder: false,
        reminder_minutes_before: 15,
        category: '',
        priority: 'medium',
        assigned_to_staff_id: null,
        assigned_to_youth_id: null,
        status: 'active',
      })
    }
    setOpenDialog(true)
  }

  const handleCloseDialog = () => {
    setOpenDialog(false)
    setEditingNote(null)
  }

  const handleSaveNote = async () => {
    try {
      const data = {
        ...formData,
        // Convert empty strings to null for datetime fields
        end_date: formData.end_date || null,
        recurrence_end_date: formData.recurrence_end_date || null,
        recurrence_pattern: formData.is_recurring ? formData.recurrence_pattern : null,
        recurrence_days_of_week: formData.recurrence_days_of_week || null,
        reminder_minutes_before: formData.has_reminder ? formData.reminder_minutes_before : null,
        category: formData.category || null,
        created_by_id: authContext?.user?.id || 1,
      }

      if (editingNote) {
        await apiClient.put(`/notes/${editingNote.id}`, data)
      } else {
        await apiClient.post('/notes/', data)
      }

      handleCloseDialog()
      loadData()
    } catch (error) {
      console.error('Error saving note:', error)
    }
  }

  const handleDeleteNote = async (id: number) => {
    if (!confirm('Are you sure you want to delete this note?')) return

    try {
      await apiClient.delete(`/notes/${id}`)
      loadData()
    } catch (error) {
      console.error('Error deleting note:', error)
    }
  }

  const handleToggleComplete = async (note: Note) => {
    try {
      if (note.is_completed) {
        await apiClient.post(`/notes/${note.id}/reopen`)
      } else {
        await apiClient.post(`/notes/${note.id}/complete`)
      }
      loadData()
    } catch (error) {
      console.error('Error toggling completion:', error)
    }
  }

  const getPriorityColor = (priority: string) => {
    const p = priorities.find((pr) => pr.value === priority)
    return p?.color || 'default'
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    return new Date(year, month + 1, 0).getDate()
  }

  const getFirstDayOfMonth = (date: Date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    return new Date(year, month, 1).getDay()
  }

  const isSameDay = (date1: Date, date2: Date) => {
    return (
      date1.getFullYear() === date2.getFullYear() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getDate() === date2.getDate()
    )
  }

  const getNotesForDate = (date: Date) => {
    return notes.filter((note) => {
      const noteDate = new Date(note.start_date)
      return isSameDay(noteDate, date)
    })
  }

  const handlePreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))
  }

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))
  }

  const handleToday = () => {
    setCurrentDate(new Date())
  }

  const renderListView = () => (
    <Box>
      {notes.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="textSecondary">No notes found. Create your first note!</Typography>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {notes.map((note) => (
            <Grid item xs={12} md={6} key={note.id}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                    <Typography variant="h6" component="div" sx={{ textDecoration: note.is_completed ? 'line-through' : 'none' }}>
                      {note.title}
                    </Typography>
                    <Box>
                      <Chip label={note.priority} color={getPriorityColor(note.priority) as any} size="small" sx={{ mr: 1 }} />
                      {note.is_completed && <Chip label="Completed" color="success" size="small" />}
                    </Box>
                  </Box>

                  {note.content && (
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                      {note.content}
                    </Typography>
                  )}

                  <Box sx={{ mb: 1 }}>
                    <Typography variant="caption" color="textSecondary">
                      📅 {formatDate(note.start_date)}
                      {note.end_date && ` → ${formatDate(note.end_date)}`}
                    </Typography>
                  </Box>

                  {note.category && (
                    <Chip label={note.category} size="small" variant="outlined" sx={{ mr: 1, mb: 1 }} />
                  )}

                  {note.is_recurring && (
                    <Chip icon={<RepeatIcon />} label={`Repeats ${note.recurrence_pattern}`} size="small" variant="outlined" sx={{ mr: 1, mb: 1 }} />
                  )}

                  {note.has_reminder && (
                    <Chip icon={<ReminderIcon />} label={`${note.reminder_minutes_before}min before`} size="small" variant="outlined" sx={{ mb: 1 }} />
                  )}

                  {(note.assigned_to_staff || note.assigned_to_youth) && (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="caption" color="textSecondary">
                        Assigned: {note.assigned_to_staff && `${note.assigned_to_staff.first_name} ${note.assigned_to_staff.last_name}`}
                        {note.assigned_to_youth && `${note.assigned_to_youth.first_name} ${note.assigned_to_youth.last_name}`}
                      </Typography>
                    </Box>
                  )}
                </CardContent>

                <CardActions>
                  <IconButton size="small" onClick={() => handleToggleComplete(note)} color={note.is_completed ? 'default' : 'success'}>
                    <CompleteIcon />
                  </IconButton>
                  <IconButton size="small" onClick={() => handleOpenDialog(note)} color="primary">
                    <EditIcon />
                  </IconButton>
                  <IconButton size="small" onClick={() => handleDeleteNote(note.id)} color="error">
                    <DeleteIcon />
                  </IconButton>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  )

  const renderCalendarView = () => {
    const daysInMonth = getDaysInMonth(currentDate)
    const firstDay = getFirstDayOfMonth(currentDate)
    const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    const today = new Date()

    // Create calendar grid
    const calendarDays: (number | null)[] = []
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
      calendarDays.push(null)
    }
    // Add the days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      calendarDays.push(day)
    }

    return (
      <Box>
        {/* Calendar Header */}
        <Paper sx={{ p: 2, mb: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <IconButton onClick={handlePreviousMonth}>
              <ChevronLeftIcon />
            </IconButton>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <Typography variant="h5" sx={{ fontWeight: 600 }}>
                {monthName}
              </Typography>
              <Button size="small" variant="outlined" onClick={handleToday}>
                Today
              </Button>
            </Box>
            <IconButton onClick={handleNextMonth}>
              <ChevronRightIcon />
            </IconButton>
          </Box>
        </Paper>

        {/* Calendar Grid */}
        <Paper sx={{ p: 2 }}>
          <Grid container spacing={1}>
            {/* Day headers */}
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <Grid item xs={12 / 7} key={day}>
                <Typography
                  variant="subtitle2"
                  align="center"
                  sx={{ fontWeight: 600, py: 1 }}
                >
                  {day}
                </Typography>
              </Grid>
            ))}

            {/* Calendar days */}
            {calendarDays.map((day, index) => {
              if (day === null) {
                return <Grid item xs={12 / 7} key={`empty-${index}`} sx={{ minHeight: 100 }} />
              }

              const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day)
              const dayNotes = getNotesForDate(date)
              const isToday = isSameDay(date, today)

              return (
                <Grid item xs={12 / 7} key={day}>
                  <Card
                    sx={{
                      minHeight: 100,
                      backgroundColor: isToday ? 'action.selected' : 'background.paper',
                      border: isToday ? 2 : 1,
                      borderColor: isToday ? 'primary.main' : 'divider',
                      cursor: dayNotes.length > 0 ? 'pointer' : 'default',
                      '&:hover': {
                        backgroundColor: 'action.hover',
                      },
                    }}
                  >
                    <CardContent sx={{ p: 1, '&:last-child': { pb: 1 } }}>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: isToday ? 600 : 400,
                          mb: 0.5,
                        }}
                      >
                        {day}
                      </Typography>

                      {dayNotes.length > 0 && (
                        <Box>
                          {dayNotes.slice(0, 3).map((note) => (
                            <Box
                              key={note.id}
                              onClick={() => handleOpenDialog(note)}
                              sx={{
                                mb: 0.5,
                                p: 0.5,
                                borderRadius: 1,
                                backgroundColor: `${getPriorityColor(note.priority)}.light`,
                                cursor: 'pointer',
                                '&:hover': {
                                  opacity: 0.8,
                                },
                              }}
                            >
                              <Typography
                                variant="caption"
                                sx={{
                                  display: 'block',
                                  fontSize: '0.7rem',
                                  textDecoration: note.is_completed ? 'line-through' : 'none',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {note.title}
                              </Typography>
                            </Box>
                          ))}
                          {dayNotes.length > 3 && (
                            <Typography variant="caption" color="textSecondary">
                              +{dayNotes.length - 3} more
                            </Typography>
                          )}
                        </Box>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              )
            })}
          </Grid>
        </Paper>
      </Box>
    )
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
          Planner
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenDialog()}>
          New Note
        </Button>
      </Box>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={3}>
            <FormControl fullWidth size="small">
              <FormLabel sx={{ mb: 0.5 }}>Category</FormLabel>
              <Select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} displayEmpty>
                <MenuItem value="">All Categories</MenuItem>
                {categories.map((cat) => (
                  <MenuItem key={cat} value={cat}>
                    {cat}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={3}>
            <FormControl fullWidth size="small">
              <FormLabel sx={{ mb: 0.5 }}>Priority</FormLabel>
              <Select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} displayEmpty>
                <MenuItem value="">All Priorities</MenuItem>
                {priorities.map((p) => (
                  <MenuItem key={p.value} value={p.value}>
                    {p.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={3}>
            <FormControl fullWidth size="small">
              <FormLabel sx={{ mb: 0.5 }}>Status</FormLabel>
              <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="completed">Completed</MenuItem>
                <MenuItem value="cancelled">Cancelled</MenuItem>
                <MenuItem value="">All</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={3}>
            <FormLabel sx={{ mb: 0.5 }}>View</FormLabel>
            <ToggleButtonGroup value={viewMode} exclusive onChange={(_, val) => val && setViewMode(val)} fullWidth size="small">
              <ToggleButton value="list">
                <ListIcon sx={{ mr: 1 }} /> List
              </ToggleButton>
              <ToggleButton value="calendar">
                <CalendarIcon sx={{ mr: 1 }} /> Calendar
              </ToggleButton>
            </ToggleButtonGroup>
          </Grid>
        </Grid>
      </Paper>

      {/* Content */}
      {loading ? <Typography>Loading...</Typography> : viewMode === 'list' ? renderListView() : renderCalendarView()}

      {/* Add/Edit Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>{editingNote ? 'Edit Note' : 'Create New Note'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Title *"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Content"
                multiline
                rows={4}
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Start Date & Time *"
                type="datetime-local"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
                required
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="End Date & Time"
                type="datetime-local"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid item xs={12}>
              <FormControlLabel
                control={<Checkbox checked={formData.all_day} onChange={(e) => setFormData({ ...formData, all_day: e.target.checked })} />}
                label="All Day Event"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <FormLabel>Category</FormLabel>
                <Select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                  <MenuItem value="">None</MenuItem>
                  {categories.map((cat) => (
                    <MenuItem key={cat} value={cat}>
                      {cat}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <FormLabel>Priority</FormLabel>
                <Select value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })}>
                  {priorities.map((p) => (
                    <MenuItem key={p.value} value={p.value}>
                      {p.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* Recurring Options */}
            <Grid item xs={12}>
              <FormControlLabel
                control={<Checkbox checked={formData.is_recurring} onChange={(e) => setFormData({ ...formData, is_recurring: e.target.checked })} />}
                label="Recurring Event"
              />
            </Grid>

            {formData.is_recurring && (
              <>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <FormLabel>Repeat Pattern</FormLabel>
                    <Select value={formData.recurrence_pattern} onChange={(e) => setFormData({ ...formData, recurrence_pattern: e.target.value })}>
                      <MenuItem value="daily">Daily</MenuItem>
                      <MenuItem value="weekly">Weekly</MenuItem>
                      <MenuItem value="monthly">Monthly</MenuItem>
                      <MenuItem value="yearly">Yearly</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Repeat Every (days/weeks/months)"
                    type="number"
                    value={formData.recurrence_interval}
                    onChange={(e) => setFormData({ ...formData, recurrence_interval: parseInt(e.target.value) || 1 })}
                    inputProps={{ min: 1 }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Repeat Until"
                    type="datetime-local"
                    value={formData.recurrence_end_date}
                    onChange={(e) => setFormData({ ...formData, recurrence_end_date: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>
              </>
            )}

            {/* Reminder Options */}
            <Grid item xs={12}>
              <FormControlLabel
                control={<Checkbox checked={formData.has_reminder} onChange={(e) => setFormData({ ...formData, has_reminder: e.target.checked })} />}
                label="Set Reminder"
              />
            </Grid>

            {formData.has_reminder && (
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Remind Me (minutes before)"
                  type="number"
                  value={formData.reminder_minutes_before}
                  onChange={(e) => setFormData({ ...formData, reminder_minutes_before: parseInt(e.target.value) || 15 })}
                  inputProps={{ min: 1 }}
                />
              </Grid>
            )}

            {/* Assignment */}
            <Grid item xs={12} sm={6}>
              <Autocomplete
                options={staff}
                getOptionLabel={(s) => `${s.last_name}, ${s.first_name}`}
                value={staff.find((s) => s.id === formData.assigned_to_staff_id) || null}
                onChange={(_, newValue) => setFormData({ ...formData, assigned_to_staff_id: newValue?.id || null })}
                renderInput={(params) => <TextField {...params} label="Assign to Staff" />}
                isOptionEqualToValue={(option, value) => option.id === value.id}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <Autocomplete
                options={youths}
                getOptionLabel={(y) => `${y.last_name}, ${y.first_name}`}
                value={youths.find((y) => y.id === formData.assigned_to_youth_id) || null}
                onChange={(_, newValue) => setFormData({ ...formData, assigned_to_youth_id: newValue?.id || null })}
                renderInput={(params) => <TextField {...params} label="Assign to Youth" />}
                isOptionEqualToValue={(option, value) => option.id === value.id}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSaveNote} variant="contained" disabled={!formData.title}>
            {editingNote ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default Notes
