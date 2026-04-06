import React, { useState } from 'react'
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
import { useTheme, alpha } from '@mui/material/styles'
import {
  Add as AddIcon,
  Close as CloseIcon,
  Delete as DeleteIcon,
  Event as EventIcon,
  Edit as EditIcon,
  PictureAsPdf as PdfIcon,
} from '@mui/icons-material'
import { useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../services/api'
import { getYouthName } from '../utils/nameHelpers'
import { downloadBlob } from '../utils/downloadBlob'
import { useYouth } from '../hooks/queries/useYouth'
import { useVisitations as useVisitationQuery } from '../hooks/queries/useVisitations'
import { useApprovedVisitors as useApprovedVisitorQuery } from '../hooks/queries/useVisitations'
import type { Youth, ApprovedVisitor, ScheduledVisitor } from '../types'
import { TableSkeleton } from '../components/common'
import { getErrorMessage } from '../utils/errorHandler'
import { useConfirmDialog } from '../hooks/useConfirmDialog'

const Visitations: React.FC = () => {
  const { confirm, ConfirmDialogComponent } = useConfirmDialog()
  const theme = useTheme()
  const queryClient = useQueryClient()

  // React Query hooks
  const { data: youths = [] } = useYouth()
  const { data: existingVisitations = [] } = useVisitationQuery()

  // UI State
  const [approvedVisitors, setApprovedVisitors] = useState<ApprovedVisitor[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [openDialog, setOpenDialog] = useState(false)
  const [selectedYouth, setSelectedYouth] = useState<Youth | null>(null)
  const [saturdayVisitors, setSaturdayVisitors] = useState<ScheduledVisitor[]>([])
  const [sundayVisitors, setSundayVisitors] = useState<ScheduledVisitor[]>([])


  // Calculate upcoming weekend dates
  const getUpcomingWeekend = () => {
    const today = new Date()
    const dayOfWeek = today.getDay()
    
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

  // Slot configuration: 6 families max per slot
  const SLOT_CAPACITY = 6
  const SLOT_LABELS: Record<string, string> = {
    sat_ss: 'Sat - Staff Secure',
    sat_hw: 'Sat - Hardware Secure',
    sun_ss: 'Sun - Staff Secure',
    sun_hw: 'Sun - Hardware Secure',
  }

  const getSecurityType = (youth: Youth): string => {
    return youth.security_level === 'Hardware Secure' ? 'hw' : 'ss'
  }

  // Count unique families (youth) per slot from existing visitations
  const getSlotFamilyCounts = () => {
    const slots: Record<string, Set<number>> = {
      sat_ss: new Set(), sat_hw: new Set(),
      sun_ss: new Set(), sun_hw: new Set(),
    }
    existingVisitations
      .filter(v => {
        const d = v.visit_date.split('T')[0]
        return d === saturday || d === sunday
      })
      .forEach(v => {
        const d = v.visit_date.split('T')[0]
        const y = youths.find(youth => youth.id === v.youth_id)
        if (!y) return
        const type = getSecurityType(y)
        if (d === saturday) slots[`sat_${type}`].add(v.youth_id)
        if (d === sunday) slots[`sun_${type}`].add(v.youth_id)
      })
    return {
      sat_ss: slots.sat_ss.size, sat_hw: slots.sat_hw.size,
      sun_ss: slots.sun_ss.size, sun_hw: slots.sun_hw.size,
    }
  }

  const slotCounts = getSlotFamilyCounts()

  // Check if a slot can accept a new family
  const canScheduleInSlot = (day: 'saturday' | 'sunday'): boolean => {
    if (!selectedYouth) return false
    const date = day === 'saturday' ? saturday : sunday
    const type = getSecurityType(selectedYouth)
    const slotKey = `${day.substring(0, 3)}_${type}` as keyof typeof slotCounts
    // Already in this slot (existing or local visitors)?
    const hasExisting = existingVisitations.some(v =>
      v.youth_id === selectedYouth.id && v.visit_date.split('T')[0] === date
    )
    const localVisitors = day === 'saturday' ? saturdayVisitors : sundayVisitors
    if (hasExisting || localVisitors.length > 0) return true
    return (slotCounts[slotKey] ?? 0) < SLOT_CAPACITY
  }

  const getSlotLabel = (): string => {
    if (!selectedYouth) return ''
    return selectedYouth.security_level === 'Hardware Secure' ? 'Hardware Secure' : 'Staff Secure'
  }

  const getSlotRemaining = (day: 'saturday' | 'sunday'): number => {
    if (!selectedYouth) return SLOT_CAPACITY
    const type = getSecurityType(selectedYouth)
    const slotKey = `${day.substring(0, 3)}_${type}` as keyof typeof slotCounts
    const count = slotCounts[slotKey] ?? 0
    return SLOT_CAPACITY - count
  }

  const loadApprovedVisitors = async (youthId: number) => {
    try {
      const response = await apiClient.listApprovedVisitors({ youth_id: youthId, is_active: true })
      setApprovedVisitors(response.data)
    } catch (err: unknown) {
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
    if (!canScheduleInSlot(day)) {
      setError(`The ${getSlotLabel()} slot for ${day === 'saturday' ? 'Saturday' : 'Sunday'} is full (${SLOT_CAPACITY} families maximum).`)
      return
    }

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
      queryClient.invalidateQueries({ queryKey: ['visitations'] })
      handleCloseDialog()
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: unknown) {
      const errorMsg = getErrorMessage(err, 'Failed to save visitation schedule')
      setError(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteVisitation = async (visitationId: number, skipConfirm: boolean = false) => {
    if (!skipConfirm) {
      const ok = await confirm({ title: 'Delete Visitation', message: 'Are you sure you want to delete this visitation?' })
      if (!ok) return
    }

    try {
      await apiClient.delete(`/visitations/${visitationId}`)
      setSuccess('Visitation deleted successfully')
      queryClient.invalidateQueries({ queryKey: ['visitations'] })
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to delete visitation'))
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

  const handleDownloadPDF = async () => {
    try {
      // Use the upcoming weekend dates for the report
      const response = await apiClient.get('/visitations/export/pdf', {
        params: {
          start_date: saturday,
          end_date: new Date(new Date(sunday).getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        },
        responseType: 'blob'
      })
      
      downloadBlob(response.data as BlobPart, `visitation_report_${saturday}.pdf`)
      
      setSuccess('PDF report downloaded successfully')
    } catch (err: unknown) {
      console.error('PDF download error:', err)
      setError('Error downloading PDF report')
    }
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
    return <TableSkeleton rows={6} columns={5} />
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
          Visitation Scheduling
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            color="primary"
            startIcon={<PdfIcon />}
            onClick={handleDownloadPDF}
          >
            Download PDF Report
          </Button>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={handleOpenDialog}
          >
            Schedule Visitation
          </Button>
        </Box>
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

      {/* Slot Capacity Overview */}
      <Card sx={{ mb: 3, p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
          Slot Availability
        </Typography>
        <Grid container spacing={2}>
          {Object.entries(SLOT_LABELS).map(([key, label]) => {
            const count = slotCounts[key as keyof typeof slotCounts]
            const isFull = count >= SLOT_CAPACITY
            return (
              <Grid item xs={6} md={3} key={key}>
                <Paper sx={{
                  p: 2,
                  textAlign: 'center',
                  border: '2px solid',
                  borderColor: isFull ? 'error.main' : 'success.main',
                  backgroundColor: isFull
                    ? alpha(theme.palette.error.main, 0.08)
                    : alpha(theme.palette.success.main, 0.08),
                }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{label}</Typography>
                  <Typography variant="h5" sx={{ color: isFull ? 'error.main' : 'success.main', fontWeight: 700 }}>
                    {count}/{SLOT_CAPACITY}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {isFull ? 'FULL' : `${SLOT_CAPACITY - count} remaining`}
                  </Typography>
                </Paper>
              </Grid>
            )
          })}
        </Grid>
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
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                          {getYouthName(youths, item.youth_id)}
                        </Typography>
                        <Chip
                          label={youths.find(y => y.id === item.youth_id)?.security_level === 'Hardware Secure' ? 'HW' : 'SS'}
                          size="small"
                          color={youths.find(y => y.id === item.youth_id)?.security_level === 'Hardware Secure' ? 'error' : 'primary'}
                          variant="outlined"
                        />
                      </Box>
                      <IconButton 
                        size="small" 
                        color="primary"
                        onClick={() => handleEditYouthVisitations(item.youth_id)}
                        title="Edit visitations"
                        aria-label="Edit visitations"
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
          <IconButton onClick={handleCloseDialog} size="small" aria-label="Close dialog">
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
              <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
                {selectedYouth.first_name} {selectedYouth.last_name}
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'center', flexWrap: 'wrap' }}>
                <Chip
                  label={getSlotLabel()}
                  color={selectedYouth.security_level === 'Hardware Secure' ? 'error' : 'primary'}
                  size="small"
                />
                <Typography variant="body2" color="textSecondary">
                  Sat: {getSlotRemaining('saturday')}/{SLOT_CAPACITY} spots
                  {' • '}
                  Sun: {getSlotRemaining('sunday')}/{SLOT_CAPACITY} spots
                </Typography>
              </Box>

              <Grid container spacing={3}>
                {/* Saturday */}
                <Grid item xs={12} md={6}>
                  <Paper sx={{ p: 2, backgroundColor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
                      Saturday ({getSlotLabel()}) - {new Date(saturday).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </Typography>
                    <Divider sx={{ mb: 2 }} />

                    {/* Slot full warning */}
                    {!canScheduleInSlot('saturday') && (
                      <Alert severity="warning" sx={{ mb: 1 }} variant="outlined">
                        Slot full — {SLOT_CAPACITY} families maximum
                      </Alert>
                    )}

                    {/* Add Visitor Dropdown */}
                    {getAvailableVisitors('saturday').length > 0 && canScheduleInSlot('saturday') && (
                      <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                        <Select
                          displayEmpty
                          onChange={(e) => {
                            handleAddVisitor('saturday', Number(e.target.value))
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
                                aria-label="Remove visitor"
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
                      Sunday ({getSlotLabel()}) - {new Date(sunday).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </Typography>
                    <Divider sx={{ mb: 2 }} />

                    {/* Slot full warning */}
                    {!canScheduleInSlot('sunday') && (
                      <Alert severity="warning" sx={{ mb: 1 }} variant="outlined">
                        Slot full — {SLOT_CAPACITY} families maximum
                      </Alert>
                    )}

                    {/* Add Visitor Dropdown */}
                    {getAvailableVisitors('sunday').length > 0 && canScheduleInSlot('sunday') && (
                      <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                        <Select
                          displayEmpty
                          onChange={(e) => {
                            handleAddVisitor('sunday', Number(e.target.value))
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
                                aria-label="Remove visitor"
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
      {ConfirmDialogComponent}
    </Box>
  )
}

export default Visitations
