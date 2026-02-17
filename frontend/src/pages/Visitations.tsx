import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Button,
  Card,
  Alert,
  CircularProgress,
  Select,
  MenuItem,
  FormControl,
  FormLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Divider,
  Paper,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Chip,
  Autocomplete,
  TextField,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import {
  Add as AddIcon,
  Close as CloseIcon,
  Delete as DeleteIcon,
  Event as EventIcon,
  Edit as EditIcon,
} from '@mui/icons-material'
import { apiClient } from '../services/api'

interface Youth {
  id: number
  first_name: string
  last_name: string
}

interface ApprovedVisitor {
  id: number
  youth_id: number
  first_name: string
  last_name: string
  relation_to_youth: string
  phone?: string
  is_active: boolean
}

interface Visitation {
  id: number
  youth_id: number
  approved_visitor_id?: number
  visitor_name?: string
  visit_date: string
  duration_minutes?: number
  notes?: string
  date_created: string
}

interface ScheduledVisitor {
  approved_visitor_id?: number
  visitor_name: string
  relation?: string
  tempId?: string
}

const Visitations: React.FC = () => {
  const theme = useTheme()

  // Data
  const [youths, setYouths] = useState<Youth[]>([])
  const [approvedVisitors, setApprovedVisitors] = useState<ApprovedVisitor[]>([])
  const [existingVisitations, setExistingVisitations] = useState<Visitation[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // UI State
  const [openDialog, setOpenDialog] = useState(false)
  const [selectedYouth, setSelectedYouth] = useState<Youth | null>(null)
  const [saturdayVisitors, setSaturdayVisitors] = useState<ScheduledVisitor[]>([])
  const [sundayVisitors, setSundayVisitors] = useState<ScheduledVisitor[]>([])

  // Calculate upcoming weekend dates
  const getUpcomingWeekend = () => {
    const today = new Date()
    const dayOfWeek = today.getDay()
    
    // Calculate days until next Saturday (6) and Sunday (0)
    let daysUntilSaturday = 6 - dayOfWeek
    if (daysUntilSaturday <= 0) daysUntilSaturday += 7
    
    let daysUntilSunday = 7 - dayOfWeek
    if (daysUntilSunday <= 0) daysUntilSunday += 7
    
    const saturday = new Date(today)
    saturday.setDate(today.getDate() + daysUntilSaturday)
    
    const sunday = new Date(today)
    sunday.setDate(today.getDate() + daysUntilSunday)
    
    return {
      saturday: saturday.toISOString().split('T')[0],
      sunday: sunday.toISOString().split('T')[0]
    }
  }

  const { saturday, sunday } = getUpcomingWeekend()

  useEffect(() => {
    loadYouth()
    loadExistingVisitations()
  }, [])

  const loadYouth = async () => {
    try {
      const response = await apiClient.get('/youth/')
      setYouths(response.data)
    } catch (err: any) {
      console.error('Error loading youth:', err)
    }
  }

  const loadExistingVisitations = async () => {
    try {
      const response = await apiClient.get('/visitations/')
      setExistingVisitations(response.data)
    } catch (err: any) {
      console.error('Error loading visitations:', err)
    }
  }

  const loadApprovedVisitors = async (youthId: number) => {
    try {
      const response = await apiClient.get('/approved-visitors/', { 
        params: { youth_id: youthId, is_active: true } 
      })
      setApprovedVisitors(response.data)
    } catch (err: any) {
      setError('Failed to load approved visitors')
    }
  }

  const handleOpenDialog = () => {
    setSelectedYouth(null)
    setSaturdayVisitors([])
    setSundayVisitors([])
    setApprovedVisitors([])
    setOpenDialog(true)
  }

  const handleCloseDialog = () => {
    setOpenDialog(false)
    setSelectedYouth(null)
    setSaturdayVisitors([])
    setSundayVisitors([])
    setApprovedVisitors([])
  }

  const handleYouthSelect = async (youthId: number) => {
    if (youthId > 0) {
      await loadApprovedVisitors(youthId)
      
      // Load existing visitations for this youth for the upcoming weekend
      const youthVisitations = existingVisitations.filter(v => {
        if (v.youth_id !== youthId) return false
        const visitDate = v.visit_date.split('T')[0]
        return visitDate === saturday || visitDate === sunday
      })

      // Populate existing visits
      const satVisits: ScheduledVisitor[] = []
      const sunVisits: ScheduledVisitor[] = []

      youthVisitations.forEach(v => {
        const visitDate = v.visit_date.split('T')[0]
        const visitor: ScheduledVisitor = {
          approved_visitor_id: v.approved_visitor_id,
          visitor_name: v.visitor_name || 'Unknown',
          tempId: `existing-${v.id}`
        }
        
        if (visitDate === saturday) {
          satVisits.push(visitor)
        } else if (visitDate === sunday) {
          sunVisits.push(visitor)
        }
      })

      setSaturdayVisitors(satVisits)
      setSundayVisitors(sunVisits)
    }
  }

  const handleAddVisitor = (day: 'saturday' | 'sunday', visitorId: number) => {
    const visitor = approvedVisitors.find(v => v.id === visitorId)
    if (!visitor) return

    const scheduledVisitor: ScheduledVisitor = {
      approved_visitor_id: visitor.id,
      visitor_name: `${visitor.first_name} ${visitor.last_name}`,
      relation: visitor.relation_to_youth,
      tempId: `${day}-${Date.now()}`
    }

    if (day === 'saturday') {
      setSaturdayVisitors([...saturdayVisitors, scheduledVisitor])
    } else {
      setSundayVisitors([...sundayVisitors, scheduledVisitor])
    }
  }

  const handleRemoveVisitor = async (day: 'saturday' | 'sunday', tempId: string) => {
    // If it's an existing visitation, delete it from the database
    if (tempId.startsWith('existing-')) {
      const visitationId = parseInt(tempId.replace('existing-', ''))
      await handleDeleteVisitation(visitationId, true)
    }
    
    // Remove from UI state
    if (day === 'saturday') {
      setSaturdayVisitors(saturdayVisitors.filter(v => v.tempId !== tempId))
    } else {
      setSundayVisitors(sundayVisitors.filter(v => v.tempId !== tempId))
    }
  }

  const handleSaveSchedule = async () => {
    if (!selectedYouth) {
      setError('Please select a youth')
      return
    }

    setLoading(true)
    try {
      // Create visitations for Saturday
      for (const visitor of saturdayVisitors) {
        if (!visitor.tempId?.startsWith('existing-')) {
          await apiClient.post('/visitations/', {
            youth_id: selectedYouth.id,
            approved_visitor_id: visitor.approved_visitor_id,
            visitor_name: visitor.visitor_name,
            visit_date: `${saturday}T10:00:00`,
            notes: 'Weekend visitation'
          })
        }
      }

      // Create visitations for Sunday
      for (const visitor of sundayVisitors) {
        if (!visitor.tempId?.startsWith('existing-')) {
          await apiClient.post('/visitations/', {
            youth_id: selectedYouth.id,
            approved_visitor_id: visitor.approved_visitor_id,
            visitor_name: visitor.visitor_name,
            visit_date: `${sunday}T10:00:00`,
            notes: 'Weekend visitation'
          })
        }
      }

      setSuccess('Visitation schedule saved successfully')
      await loadExistingVisitations()
      handleCloseDialog()
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Failed to save visitation schedule'
      setError(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteVisitation = async (visitationId: number, skipConfirm: boolean = false) => {
    if (!skipConfirm && !confirm('Are you sure you want to delete this visitation?')) return

    try {
      await apiClient.delete(`/visitations/${visitationId}`)
      setSuccess('Visitation deleted successfully')
      await loadExistingVisitations()
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Failed to delete visitation'
      setError(errorMsg)
    }
  }

  const handleEditYouthVisitations = async (youthId: number) => {
    const youth = youths.find(y => y.id === youthId)
    if (youth) {
      setSelectedYouth(youth)
    }
    await loadApprovedVisitors(youthId)
    
    // Load existing visitations for this youth for the upcoming weekend
    const youthVisitations = existingVisitations.filter(v => {
      if (v.youth_id !== youthId) return false
      const visitDate = v.visit_date.split('T')[0]
      return visitDate === saturday || visitDate === sunday
    })

    // Populate existing visits
    const satVisits: ScheduledVisitor[] = []
    const sunVisits: ScheduledVisitor[] = []

    youthVisitations.forEach(v => {
      const visitDate = v.visit_date.split('T')[0]
      const visitor: ScheduledVisitor = {
        approved_visitor_id: v.approved_visitor_id,
        visitor_name: v.visitor_name || 'Unknown',
        tempId: `existing-${v.id}`
      }
      
      if (visitDate === saturday) {
        satVisits.push(visitor)
      } else if (visitDate === sunday) {
        sunVisits.push(visitor)
      }
    })

    setSaturdayVisitors(satVisits)
    setSundayVisitors(sunVisits)
    setOpenDialog(true)
  }

  const getYouthName = (youthId: number) => {
    const youth = youths.find(y => y.id === youthId)
    return youth ? `${youth.first_name} ${youth.last_name}` : 'Unknown'
  }

  const formatDate = (dateStr: string) => {
    // Parse as local date to avoid timezone shift
    const [year, month, day] = dateStr.split('-').map(Number)
    const date = new Date(year, month - 1, day)
    return date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })
  }

  // Get available visitors (not already added)
  const getAvailableVisitors = (day: 'saturday' | 'sunday') => {
    const addedIds = day === 'saturday' 
      ? saturdayVisitors.map(v => v.approved_visitor_id)
      : sundayVisitors.map(v => v.approved_visitor_id)
    
    return approvedVisitors.filter(v => !addedIds.includes(v.id))
  }

  if (loading && existingVisitations.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
          Visitation Scheduling
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          onClick={handleOpenDialog}
        >
          Schedule Visitation
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      {/* Upcoming Weekend Info */}
      <Card sx={{ mb: 3, p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <EventIcon color="primary" />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Upcoming Weekend
          </Typography>
        </Box>
        <Typography variant="body1" color="textSecondary">
          Saturday: {formatDate(saturday)}
        </Typography>
        <Typography variant="body1" color="textSecondary">
          Sunday: {formatDate(sunday)}
        </Typography>
      </Card>

      {/* Existing Visitations */}
      <Card sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
          Scheduled Visitations
        </Typography>
        
        {existingVisitations.length === 0 ? (
          <Typography color="textSecondary">No visitations scheduled yet</Typography>
        ) : (
          <Grid container spacing={2}>
            {existingVisitations
              .filter(v => {
                const visitDate = v.visit_date.split('T')[0]
                return visitDate === saturday || visitDate === sunday
              })
              .reduce((acc, v) => {
                const existing = acc.find(item => item.youth_id === v.youth_id)
                if (existing) {
                  const visitDate = v.visit_date.split('T')[0]
                  if (visitDate === saturday) {
                    existing.saturday.push({ id: v.id, name: v.visitor_name || 'Unknown' })
                  } else {
                    existing.sunday.push({ id: v.id, name: v.visitor_name || 'Unknown' })
                  }
                } else {
                  const visitDate = v.visit_date.split('T')[0]
                  acc.push({
                    youth_id: v.youth_id,
                    saturday: visitDate === saturday ? [{ id: v.id, name: v.visitor_name || 'Unknown' }] : [],
                    sunday: visitDate === sunday ? [{ id: v.id, name: v.visitor_name || 'Unknown' }] : []
                  })
                }
                return acc
              }, [] as Array<{youth_id: number, saturday: Array<{id: number, name: string}>, sunday: Array<{id: number, name: string}>}>)
              .map((item) => (
                <Grid item xs={12} md={6} key={item.youth_id}>
                  <Paper sx={{ p: 2, position: 'relative' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {getYouthName(item.youth_id)}
                      </Typography>
                      <IconButton 
                        size="small" 
                        color="primary"
                        onClick={() => handleEditYouthVisitations(item.youth_id)}
                        title="Edit visitations"
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="caption" color="textSecondary">Saturday</Typography>
                        {item.saturday.length > 0 ? (
                          item.saturday.map((visitor) => (
                            <Chip 
                              key={visitor.id} 
                              label={visitor.name} 
                              size="small" 
                              sx={{ mt: 0.5, mr: 0.5 }}
                              onDelete={() => handleDeleteVisitation(visitor.id)}
                              deleteIcon={<DeleteIcon />}
                            />
                          ))
                        ) : (
                          <Typography variant="body2" color="textSecondary">None</Typography>
                        )}
                      </Box>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="caption" color="textSecondary">Sunday</Typography>
                        {item.sunday.length > 0 ? (
                          item.sunday.map((visitor) => (
                            <Chip 
                              key={visitor.id} 
                              label={visitor.name} 
                              size="small" 
                              sx={{ mt: 0.5, mr: 0.5 }}
                              onDelete={() => handleDeleteVisitation(visitor.id)}
                              deleteIcon={<DeleteIcon />}
                            />
                          ))
                        ) : (
                          <Typography variant="body2" color="textSecondary">None</Typography>
                        )}
                      </Box>
                    </Box>
                  </Paper>
                </Grid>
              ))}
          </Grid>
        )}
      </Card>

      {/* Schedule Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Schedule Weekend Visitation
          <IconButton onClick={handleCloseDialog} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          <Box sx={{ mb: 3 }}>
            <FormControl fullWidth>
              <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Select Youth *</FormLabel>
              <Autocomplete
                options={youths}
                getOptionLabel={(youth) => `${youth.last_name}, ${youth.first_name}`}
                value={selectedYouth}
                onChange={(_, newValue) => {
                  setSelectedYouth(newValue)
                  if (newValue) {
                    handleYouthSelect(newValue.id)
                  } else {
                    setApprovedVisitors([])
                  }
                }}
                renderInput={(params) => (
                  <TextField {...params} placeholder="Search for a youth..." variant="outlined" />
                )}
                isOptionEqualToValue={(option, value) => option.id === value.id}
              />
            </FormControl>
          </Box>

          {selectedYouth && (
            <>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                {selectedYouth.first_name} {selectedYouth.last_name}
              </Typography>

              <Grid container spacing={3}>
                {/* Saturday */}
                <Grid item xs={12} md={6}>
                  <Paper sx={{ p: 2, backgroundColor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
                      Saturday - {new Date(saturday).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </Typography>
                    <Divider sx={{ mb: 2 }} />

                    {/* Add Visitor Dropdown */}
                    {getAvailableVisitors('saturday').length > 0 && (
                      <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                        <Select
                          displayEmpty
                          onChange={(e) => {
                            handleAddVisitor('saturday', e.target.value as number)
                            e.target.value = '' as any
                          }}
                          value=""
                        >
                          <MenuItem value="" disabled>
                            <em>+ Add Visitor</em>
                          </MenuItem>
                          {getAvailableVisitors('saturday').map(v => (
                            <MenuItem key={v.id} value={v.id}>
                              {v.first_name} {v.last_name} ({v.relation_to_youth})
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    )}

                    {/* Visitor List */}
                    {saturdayVisitors.length === 0 ? (
                      <Typography variant="body2" color="textSecondary" sx={{ textAlign: 'center', py: 2 }}>
                        No visitors scheduled
                      </Typography>
                    ) : (
                      <List dense>
                        {saturdayVisitors.map((visitor) => (
                          <ListItem
                            key={visitor.tempId}
                            secondaryAction={
                              <IconButton
                                edge="end"
                                size="small"
                                onClick={() => handleRemoveVisitor('saturday', visitor.tempId!)}
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            }
                          >
                            <ListItemText
                              primary={visitor.visitor_name}
                              secondary={visitor.relation}
                            />
                          </ListItem>
                        ))}
                      </List>
                    )}
                  </Paper>
                </Grid>

                {/* Sunday */}
                <Grid item xs={12} md={6}>
                  <Paper sx={{ p: 2, backgroundColor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
                      Sunday - {new Date(sunday).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </Typography>
                    <Divider sx={{ mb: 2 }} />

                    {/* Add Visitor Dropdown */}
                    {getAvailableVisitors('sunday').length > 0 && (
                      <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                        <Select
                          displayEmpty
                          onChange={(e) => {
                            handleAddVisitor('sunday', e.target.value as number)
                            e.target.value = '' as any
                          }}
                          value=""
                        >
                          <MenuItem value="" disabled>
                            <em>+ Add Visitor</em>
                          </MenuItem>
                          {getAvailableVisitors('sunday').map(v => (
                            <MenuItem key={v.id} value={v.id}>
                              {v.first_name} {v.last_name} ({v.relation_to_youth})
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    )}

                    {/* Visitor List */}
                    {sundayVisitors.length === 0 ? (
                      <Typography variant="body2" color="textSecondary" sx={{ textAlign: 'center', py: 2 }}>
                        No visitors scheduled
                      </Typography>
                    ) : (
                      <List dense>
                        {sundayVisitors.map((visitor) => (
                          <ListItem
                            key={visitor.tempId}
                            secondaryAction={
                              <IconButton
                                edge="end"
                                size="small"
                                onClick={() => handleRemoveVisitor('sunday', visitor.tempId!)}
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            }
                          >
                            <ListItemText
                              primary={visitor.visitor_name}
                              secondary={visitor.relation}
                            />
                          </ListItem>
                        ))}
                      </List>
                    )}
                  </Paper>
                </Grid>
              </Grid>

              {approvedVisitors.length === 0 && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  This youth has no approved visitors. Add approved visitors first.
                </Alert>
              )}
            </>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            onClick={handleSaveSchedule}
            variant="contained"
            color="primary"
            disabled={loading || !selectedYouth || (saturdayVisitors.length === 0 && sundayVisitors.length === 0)}
          >
            {loading ? <CircularProgress size={20} /> : 'Save Schedule'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default Visitations
