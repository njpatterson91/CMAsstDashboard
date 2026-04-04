import React, { useState, useEffect, useDeferredValue, useMemo, memo, useCallback } from 'react'
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  Alert,
  CircularProgress,
  Table,
  TableContainer,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Chip,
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
  Tabs,
  Tab,
  Input,
  Autocomplete,
  Collapse,
  IconButton as MuiIconButton,
  Stepper,
  Step,
  StepLabel,
  Checkbox,
  Toolbar,
} from '@mui/material'
import { useTheme, Theme } from '@mui/material/styles'
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  CloudUpload as CloudUploadIcon,
} from '@mui/icons-material'
import { useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../services/api'
import { getErrorMessage } from '../utils/errorHandler'
import { useConfirmDialog } from '../hooks/useConfirmDialog'
import { getYouthName } from '../utils/nameHelpers'
import { useYouth } from '../hooks/queries/useYouth'
import { useStaff } from '../hooks/queries/useStaff'
import { useAutoSave } from '../hooks/useAutoSave'
import { usePersistedFilters } from '../hooks/usePersistedFilters'
import { PageSkeleton } from '../components/common'
import { scrollToError } from '../utils/errorHandler'
import YouthQuickPreview from '../components/youth/YouthQuickPreview'
import { useWriteups as useWriteupsQuery, useWriteupStatusCounts, useOffenseCategories as useOffenseCategoriesQuery, useResidentResponses as useResidentResponsesQuery, useBoardOutcomes as useBoardOutcomesQuery } from '../hooks/queries/useWriteups'

interface FormData {
  youth_id: number
  offense_category_id: number
  incident_date: string
  incident_time: string
  incident_location: string
  incident_description: string
  youth_statement: string
  issuing_staff_id: number
  issuing_staff_name: string
  resident_response_id: number
  board_hearing_conducted: boolean
  board_hearing_date: string
  board_notes: string
  status: string
  board_outcome_id: number
}

interface Youth {
  id: number
  first_name: string
  last_name: string
}

interface Staff {
  id: number
  first_name: string
  last_name: string
  position: string
}

interface OffenseCategory {
  id: number
  category_name: string
  category_type: string
  points: number
  description?: string
}

interface ResidentResponse {
  id: number
  response_type: string
  description?: string
}

interface DisciplinaryBoardOutcome {
  id: number
  outcome_type: string
  description?: string
}

interface Writeup {
  id: number
  youth_id: number
  offense_category_id: number
  incident_date: string
  incident_time?: string
  incident_location: string
  incident_description?: string
  youth_statement?: string
  issuing_staff_id?: number
  issuing_staff_name?: string
  resident_response_id?: number
  board_outcome_id?: number
  board_hearing_conducted: boolean
  board_hearing_date?: string
  board_notes?: string
  supervisor_notes?: string
  status: string
  date_created: string
  pdf_filename?: string
}

interface WriteupDetail extends Writeup {
  offense_category?: OffenseCategory
  issuing_staff?: Staff
  resident_response?: ResidentResponse
  board_outcome?: DisciplinaryBoardOutcome
}

// Memoized preview component to avoid re-rendering on every keystroke
interface WriteupPreviewProps {
  formData: FormData
  youths: Youth[]
  offenseCategories: OffenseCategory[]
  residentResponses: ResidentResponse[]
  boardOutcomes: DisciplinaryBoardOutcome[]
  staff: Staff[]
  theme: Theme
  pdfUrl: string | null
}

const WriteupPreview = memo(({ formData, youths, offenseCategories, residentResponses, boardOutcomes, staff, theme, pdfUrl }: WriteupPreviewProps) => {

  const getOffenseName = (categoryId: number) => {
    const category = offenseCategories.find(c => c.id === categoryId)
    return category ? category.category_name : 'Unknown'
  }

  const getOffensePoints = (categoryId: number) => {
    const category = offenseCategories.find(c => c.id === categoryId)
    return category ? category.points : 0
  }

  return (
    <Grid item xs={12} md={6} sx={{ p: 3, backgroundColor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50', overflowY: 'auto', maxHeight: '80vh' }}>
      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
        📄 Writeup Preview
      </Typography>
      
      {/* Show PDF if available, otherwise show formatted preview */}
      {pdfUrl ? (
        <Box sx={{ width: '100%', height: 'calc(80vh - 100px)' }}>
          <iframe
            src={`${pdfUrl}#toolbar=0`}
            style={{
              width: '100%',
              height: '100%',
              border: '1px solid',
              borderColor: theme.palette.divider,
              borderRadius: '4px',
            }}
            title="Writeup PDF Preview"
          />
        </Box>
      ) : (
      <Paper elevation={3} sx={{ p: 3, backgroundColor: 'background.paper' }}>
        {/* Preview Header */}
        <Box sx={{ mb: 3, pb: 2, borderBottom: 2, borderColor: 'primary.main' }}>
          <Typography variant="h5" sx={{ fontWeight: 'bold', color: 'primary.main', mb: 1 }}>
            INCIDENT WRITEUP
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Status: {formData.status}
          </Typography>
        </Box>

        {/* Youth Information */}
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 0.5, color: 'text.secondary' }}>
            YOUTH:
          </Typography>
          <Typography variant="body1" sx={{ fontWeight: 600 }}>
            {formData.youth_id ? getYouthName(youths, formData.youth_id) : 'Not selected'}
          </Typography>
        </Box>

        {/* Offense Information */}
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 0.5, color: 'text.secondary' }}>
            OFFENSE:
          </Typography>
          <Typography variant="body1" sx={{ fontWeight: 600 }}>
            {formData.offense_category_id ? getOffenseName(formData.offense_category_id) : 'Not selected'}
          </Typography>
          {formData.offense_category_id > 0 && (
            <Chip
              label={`${getOffensePoints(formData.offense_category_id)} Points`}
              size="small"
              color="primary"
              sx={{ mt: 1 }}
            />
          )}
        </Box>

        {/* Incident Details */}
        <Divider sx={{ my: 2 }} />
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: 'text.secondary' }}>
            INCIDENT DETAILS:
          </Typography>
          <Box sx={{ pl: 2 }}>
            <Typography variant="body2" sx={{ mb: 0.5 }}>
              <strong>Date:</strong> {formData.incident_date ? new Date(formData.incident_date).toLocaleDateString() : 'Not set'}
              {formData.incident_time && ` at ${formData.incident_time}`}
            </Typography>
            <Typography variant="body2" sx={{ mb: 1 }}>
              <strong>Location:</strong> {formData.incident_location || 'Not specified'}
            </Typography>
            <Typography variant="body2" sx={{ mt: 1 }}>
              <strong>Description:</strong>
            </Typography>
            <Paper variant="outlined" sx={{ p: 1.5, mt: 0.5, backgroundColor: 'action.hover' }}>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                {formData.incident_description || 'No description provided'}
              </Typography>
            </Paper>
          </Box>
        </Box>

        {/* Youth Statement */}
        {formData.youth_statement && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: 'text.secondary' }}>
              YOUTH STATEMENT:
            </Typography>
            <Paper variant="outlined" sx={{ p: 1.5, backgroundColor: 'action.hover' }}>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                {formData.youth_statement}
              </Typography>
            </Paper>
          </Box>
        )}

        {/* Response Type */}
        {formData.resident_response_id > 0 && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 0.5, color: 'text.secondary' }}>
              RESPONSE TYPE:
            </Typography>
            <Typography variant="body2">
              {residentResponses.find(r => r.id === formData.resident_response_id)?.response_type || 'Unknown'}
            </Typography>
          </Box>
        )}

        {/* Staff Information */}
        <Divider sx={{ my: 2 }} />
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 0.5, color: 'text.secondary' }}>
            ISSUING STAFF:
          </Typography>
          <Typography variant="body2">
            {formData.issuing_staff_id ? 
              staff.find(s => s.id === formData.issuing_staff_id)?.first_name + ' ' + 
              staff.find(s => s.id === formData.issuing_staff_id)?.last_name + 
              ' (' + staff.find(s => s.id === formData.issuing_staff_id)?.position + ')'
              : 'Not assigned'}
          </Typography>
        </Box>

        {/* Board Information */}
        {formData.board_hearing_conducted && (
          <>
            <Divider sx={{ my: 2 }} />
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: 'text.secondary' }}>
                DISCIPLINARY BOARD:
              </Typography>
              <Box sx={{ pl: 2 }}>
                {formData.board_hearing_date && (
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    <strong>Hearing Date:</strong> {new Date(formData.board_hearing_date).toLocaleDateString()}
                  </Typography>
                )}
                {formData.board_outcome_id > 0 && (
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    <strong>Outcome:</strong> {boardOutcomes.find(o => o.id === formData.board_outcome_id)?.outcome_type || 'Unknown'}
                  </Typography>
                )}
                {formData.board_notes && (
                  <>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      <strong>Notes:</strong>
                    </Typography>
                    <Paper variant="outlined" sx={{ p: 1.5, mt: 0.5, backgroundColor: 'action.hover' }}>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                        {formData.board_notes}
                      </Typography>
                    </Paper>
                  </>
                )}
              </Box>
            </Box>
          </>
        )}

        {/* Footer */}
        <Divider sx={{ my: 2 }} />
        <Typography variant="caption" color="textSecondary" sx={{ fontStyle: 'italic', display: 'block', textAlign: 'center' }}>
          This is a preview of how the writeup will appear
        </Typography>
      </Paper>
      )}
    </Grid>
  )
})
WriteupPreview.displayName = 'WriteupPreview'

// Dialog component with its own form state — isolates re-renders from the parent
interface WriteupDialogProps {
  open: boolean
  editingWriteup: WriteupDetail | null
  youths: Youth[]
  staff: Staff[]
  offenseCategories: OffenseCategory[]
  residentResponses: ResidentResponse[]
  boardOutcomes: DisciplinaryBoardOutcome[]
  onClose: () => void
  onSave: (formData: FormData, isEdit: boolean) => Promise<void>
}

const RECENT_YOUTH_KEY = 'cm_recent_youth_ids'

const getRecentYouthIds = (): number[] => {
  try { return JSON.parse(localStorage.getItem(RECENT_YOUTH_KEY) || '[]') } catch { return [] }
}

const addRecentYouth = (id: number) => {
  const recent = getRecentYouthIds().filter((r) => r !== id)
  recent.unshift(id)
  localStorage.setItem(RECENT_YOUTH_KEY, JSON.stringify(recent.slice(0, 10)))
}

const getNowTime = () => {
  const now = new Date()
  const mins = Math.round(now.getMinutes() / 15) * 15
  const h = (mins >= 60 ? now.getHours() + 1 : now.getHours()).toString().padStart(2, '0')
  const m = (mins % 60).toString().padStart(2, '0')
  return `${h}:${m}`
}

const WriteupDialog = memo(({ open, editingWriteup, youths, staff, offenseCategories, residentResponses, boardOutcomes, onClose, onSave }: WriteupDialogProps) => {
  const theme = useTheme()

  const defaultFormData: FormData = {
    youth_id: 0,
    offense_category_id: 0,
    incident_date: new Date().toISOString().split('T')[0],
    incident_time: getNowTime(),
    incident_location: '',
    incident_description: '',
    youth_statement: '',
    issuing_staff_id: 0,
    issuing_staff_name: '',
    resident_response_id: 0,
    board_hearing_conducted: false,
    board_hearing_date: '',
    board_notes: '',
    status: 'Draft',
    board_outcome_id: 0,
  }

  const [formData, setFormData] = useState<FormData>(defaultFormData)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [activeStep, setActiveStep] = useState(0)

  const STEPS = ['Incident Details', 'Youth Response', 'Board Review & Status']

  // Auto-save draft to localStorage
  const draftKey = editingWriteup ? String(editingWriteup.id) : 'new'
  const { hasDraft, restoreDraft, discardDraft, clearDraft } = useAutoSave<FormData>({
    key: draftKey,
    data: formData,
    delay: 2000,
    enabled: open && formData.status === 'Draft',
  })

  // Sync form data when dialog opens or editingWriteup changes
  useEffect(() => {
    if (open && editingWriteup) {
      setFormData({
        youth_id: editingWriteup.youth_id,
        offense_category_id: editingWriteup.offense_category_id,
        incident_date: editingWriteup.incident_date.split('T')[0],
        incident_time: editingWriteup.incident_time || '09:00',
        incident_location: editingWriteup.incident_location,
        incident_description: editingWriteup.incident_description || '',
        youth_statement: editingWriteup.youth_statement || '',
        issuing_staff_id: editingWriteup.issuing_staff_id || 0,
        issuing_staff_name: editingWriteup.issuing_staff_name || '',
        resident_response_id: editingWriteup.resident_response_id || 0,
        board_hearing_conducted: editingWriteup.board_hearing_conducted,
        board_hearing_date: editingWriteup.board_hearing_date ? editingWriteup.board_hearing_date.split('T')[0] : '',
        board_notes: editingWriteup.board_notes || '',
        status: editingWriteup.status,
        board_outcome_id: editingWriteup.board_outcome_id || 0,
      })
    } else if (open) {
      setFormData(defaultFormData)
    }
    setFormErrors({})
    setActiveStep(0)
  }, [open, editingWriteup])

  const deferredFormData = useDeferredValue(formData)

  const pdfUrl = useMemo(() => {
    if (editingWriteup?.pdf_filename) {
      return apiClient.getWriteupPDFUrl(editingWriteup.id)
    }
    return null
  }, [editingWriteup?.id, editingWriteup?.pdf_filename])

  const validateStep = (step: number) => {
    const errors: Record<string, string> = {}
    if (step === 0) {
      if (!formData.youth_id) errors.youth_id = 'Youth is required'
      if (!formData.offense_category_id) errors.offense_category_id = 'Offense category is required'
      if (!formData.incident_date) errors.incident_date = 'Incident date is required'
      if (!formData.incident_location.trim()) errors.incident_location = 'Location is required'
      if (!formData.incident_description.trim()) errors.incident_description = 'Description is required'
    }
    setFormErrors(errors)
    const keys = Object.keys(errors)
    if (keys.length > 0) {
      setTimeout(() => scrollToError(keys[0] + '-error'), 50)
    }
    return keys.length === 0
  }

  const validateForm = () => validateStep(0)

  const handleNext = () => {
    if (validateStep(activeStep)) {
      setActiveStep(prev => prev + 1)
    }
  }

  const handleBack = () => {
    setActiveStep(prev => prev - 1)
  }

  const handleSave = async () => {
    if (!validateForm()) return
    setSaving(true)
    try {
      await onSave(formData, !!editingWriteup)
      clearDraft()
    } finally {
      setSaving(false)
    }
  }

  const handleRestoreDraft = () => {
    const draft = restoreDraft()
    if (draft) setFormData(draft)
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xl" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        {editingWriteup ? 'Edit Writeup' : 'Create New Writeup'}
        <MuiIconButton onClick={onClose} size="small" aria-label="Close dialog">
          <CloseIcon />
        </MuiIconButton>
      </DialogTitle>

      {/* Draft restoration banner */}
      <Collapse in={hasDraft}>
        <Alert
          severity="info"
          sx={{ mx: 2, mt: 1 }}
          action={
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button color="inherit" size="small" onClick={handleRestoreDraft}>
                Restore
              </Button>
              <Button color="inherit" size="small" onClick={discardDraft}>
                Discard
              </Button>
            </Box>
          }
        >
          A saved draft was found. Would you like to restore it?
        </Alert>
      </Collapse>

      <DialogContent dividers sx={{ maxHeight: '80vh', overflowY: 'auto', p: 0 }}>
        <Grid container sx={{ minHeight: '70vh' }}>
          {/* Left Side: Edit Form */}
          <Grid item xs={12} md={6} sx={{ p: 3, overflowY: 'auto', maxHeight: '80vh', borderRight: { md: 1 }, borderColor: { md: 'divider' } }}>
            <Stepper activeStep={activeStep} sx={{ mb: 3 }}>
              {STEPS.map((label) => (
                <Step key={label}>
                  <StepLabel>{label}</StepLabel>
                </Step>
              ))}
            </Stepper>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {activeStep === 0 && (
                <>
              {/* Youth & Offense Section */}
              <Typography variant="h6" sx={{ fontWeight: 600, mt: 1 }}>
                Incident Details
              </Typography>

              <FormControl fullWidth error={!!formErrors.youth_id}>
                <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Youth *</FormLabel>
                <Autocomplete
                  options={youths}
                  groupBy={(option) => {
                    const recent = getRecentYouthIds()
                    return recent.includes(option.id) ? 'Recent' : 'All Youth'
                  }}
                  getOptionLabel={(option) => `${option.first_name} ${option.last_name}`}
                  value={youths.find((y) => y.id === formData.youth_id) || null}
                  onChange={(_event, value) => {
                    const id = value?.id || 0
                    setFormData({ ...formData, youth_id: id })
                    setFormErrors({ ...formErrors, youth_id: '' })
                    if (id) addRecentYouth(id)
                  }}
                  filterOptions={(options, state) => {
                    const inputValue = state.inputValue.toLowerCase()
                    if (!inputValue) return options
                    return options.filter((option) => {
                      const label = `${option.first_name} ${option.last_name}`.toLowerCase()
                      let inputIndex = 0
                      for (let i = 0; i < label.length && inputIndex < inputValue.length; i++) {
                        if (label[i] === inputValue[inputIndex]) inputIndex++
                      }
                      return inputIndex === inputValue.length
                    })
                  }}
                  renderInput={(params) => (
                    <TextField {...params} placeholder="Search youth by name..." error={!!formErrors.youth_id} aria-invalid={!!formErrors.youth_id} aria-describedby={formErrors.youth_id ? 'youth-id-error' : undefined} />
                  )}
                  noOptionsText="No matching youth found"
                />
                {formErrors.youth_id && (
                  <Typography variant="caption" color="error" id="youth-id-error">{formErrors.youth_id}</Typography>
                )}
              </FormControl>

              <FormControl fullWidth error={!!formErrors.offense_category_id}>
                <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Offense Category *</FormLabel>
                <Autocomplete
                  options={offenseCategories}
                  getOptionLabel={(option) => `${option.category_name} (${option.points} pts - ${option.category_type})`}
                  value={offenseCategories.find((cat) => cat.id === formData.offense_category_id) || null}
                  onChange={(_event, value) => {
                    setFormData({ ...formData, offense_category_id: value?.id || 0 })
                    setFormErrors({ ...formErrors, offense_category_id: '' })
                  }}
                  filterOptions={(options, state) => {
                    const inputValue = state.inputValue.toLowerCase()
                    if (!inputValue) return options
                    return options.filter((option) => {
                      const label = `${option.category_name} ${option.category_type}`.toLowerCase()
                      let inputIndex = 0
                      for (let i = 0; i < label.length && inputIndex < inputValue.length; i++) {
                        if (label[i] === inputValue[inputIndex]) inputIndex++
                      }
                      return inputIndex === inputValue.length
                    })
                  }}
                  renderInput={(params) => (
                    <TextField {...params} placeholder="Search offense categories..." error={!!formErrors.offense_category_id} aria-invalid={!!formErrors.offense_category_id} aria-describedby={formErrors.offense_category_id ? 'offense-category-error' : undefined} />
                  )}
                  noOptionsText="No matching offense categories"
                />
                {formErrors.offense_category_id && (
                  <Typography variant="caption" color="error" id="offense-category-error">{formErrors.offense_category_id}</Typography>
                )}
              </FormControl>

              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Incident Date *"
                    type="date"
                    value={formData.incident_date}
                    onChange={(e) => setFormData({ ...formData, incident_date: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                    error={!!formErrors.incident_date}
                    inputProps={{ 'aria-invalid': !!formErrors.incident_date, 'aria-describedby': formErrors.incident_date ? 'incident-date-error' : undefined }}
                  />
                  {formErrors.incident_date && (
                    <Typography variant="caption" color="error" id="incident-date-error">{formErrors.incident_date}</Typography>
                  )}
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Incident Time"
                    type="time"
                    value={formData.incident_time}
                    onChange={(e) => setFormData({ ...formData, incident_time: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>
              </Grid>

              <TextField
                fullWidth
                label="Incident Location *"
                value={formData.incident_location}
                onChange={(e) => {
                  setFormData({ ...formData, incident_location: e.target.value })
                  setFormErrors({ ...formErrors, incident_location: '' })
                }}
                error={!!formErrors.incident_location}
                helperText={formErrors.incident_location}
                inputProps={{ 'aria-invalid': !!formErrors.incident_location, 'aria-describedby': formErrors.incident_location ? 'incident-location-error' : undefined }}
                FormHelperTextProps={formErrors.incident_location ? { id: 'incident-location-error' } : undefined}
              />

              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
                  <FormLabel sx={{ fontWeight: 500 }}>Incident Description *</FormLabel>
                  {formData.incident_description !== 'TBD' && (
                    <Button
                      size="small"
                      variant="outlined"
                      color="warning"
                      onClick={() => {
                        setFormData({ ...formData, incident_description: 'TBD' })
                        setFormErrors({ ...formErrors, incident_description: '' })
                      }}
                      sx={{ textTransform: 'none', fontSize: '0.75rem', py: 0.25 }}
                    >
                      Mark as TBD
                    </Button>
                  )}
                </Box>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  value={formData.incident_description}
                  onChange={(e) => {
                    setFormData({ ...formData, incident_description: e.target.value })
                    setFormErrors({ ...formErrors, incident_description: '' })
                  }}
                  error={!!formErrors.incident_description}
                  helperText={formErrors.incident_description || (formData.incident_description === 'TBD' ? 'Remember to add a full description later' : '')}
                  inputProps={{ 'aria-invalid': !!formErrors.incident_description, 'aria-describedby': formErrors.incident_description ? 'incident-description-error' : undefined }}
                  FormHelperTextProps={formErrors.incident_description ? { id: 'incident-description-error' } : (formData.incident_description === 'TBD' ? { sx: { color: 'warning.main' } } : undefined)}
                />
              </Box>

              {/* Youth Response Section */}
                </>
              )}

              {activeStep === 1 && (
                <>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Youth Response
              </Typography>

              <FormControl fullWidth>
                <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Response Type</FormLabel>
                <Select
                  value={formData.resident_response_id}
                  onChange={(e) => {
                    const selectedId = e.target.value as number
                    const selected = residentResponses.find(r => r.id === selectedId)
                    const newStatus = selected?.response_type === 'Pleads Not Guilty' ? 'Pending_Board_Review' : 'Submitted'
                    setFormData({ ...formData, resident_response_id: selectedId, status: newStatus })
                  }}
                >
                  <MenuItem value={0}>Select response...</MenuItem>
                  {residentResponses.map(r => (
                    <MenuItem key={r.id} value={r.id}>
                      {r.response_type}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* Board Hearing Section */}
                </>
              )}

              {activeStep === 2 && (
                <>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Disciplinary Board
              </Typography>

              <FormControl>
                <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Board Hearing Conducted</FormLabel>
                <Select
                  value={formData.board_hearing_conducted ? 'yes' : 'no'}
                  onChange={(e) => setFormData({ ...formData, board_hearing_conducted: e.target.value === 'yes' })}
                >
                  <MenuItem value="no">No</MenuItem>
                  <MenuItem value="yes">Yes</MenuItem>
                </Select>
              </FormControl>

              {formData.board_hearing_conducted && (
                <>
                  <TextField
                    fullWidth
                    label="Board Hearing Date"
                    type="date"
                    value={formData.board_hearing_date}
                    onChange={(e) => setFormData({ ...formData, board_hearing_date: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                  />

                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Board Outcome</FormLabel>
                    <Select
                      value={formData.board_outcome_id}
                      onChange={(e) => setFormData({ ...formData, board_outcome_id: e.target.value as number })}
                    >
                      <MenuItem value={0}>Select outcome...</MenuItem>
                      {boardOutcomes.map(o => (
                        <MenuItem key={o.id} value={o.id}>
                          {o.outcome_type}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <TextField
                    fullWidth
                    label="Board Notes"
                    multiline
                    rows={2}
                    value={formData.board_notes}
                    onChange={(e) => setFormData({ ...formData, board_notes: e.target.value })}
                  />
                </>
              )}

              {/* Status Section */}
              <FormControl fullWidth>
                <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Status</FormLabel>
                <Select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                >
                  <MenuItem value="Draft">Draft</MenuItem>
                  <MenuItem value="Submitted">Submitted</MenuItem>
                  <MenuItem value="Pending_Board_Review">Pending Board Review</MenuItem>
                  <MenuItem value="Closed">Closed</MenuItem>
                </Select>
              </FormControl>

              {/* PDF Rename Notice */}
              {editingWriteup?.pdf_filename && 
               editingWriteup?.status === 'Draft' && 
               (formData.status === 'Submitted' || formData.status === 'Pending_Board_Review') && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  <strong>Note:</strong> When you save this writeup, the PDF will be automatically renamed to something like: 
                  <br />
                  <Typography variant="body2" sx={{ fontFamily: 'monospace', mt: 1 }}>
                    Youth_{getYouthName(youths, formData.youth_id).replace(' ', '_')}_
                    {new Date(formData.incident_date).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }).replace(/\//g, '')}_{formData.incident_time.replace(':', '')}.pdf
                  </Typography>
                  <Typography variant="caption" color="textSecondary" sx={{ mt: 0.5, display: 'block' }}>
                    A numeric suffix (e.g. _2) will be added if a file with the same name already exists.
                  </Typography>
                </Alert>
              )}
                </>
              )}
            </Box>
          </Grid>

          {/* Right Side: Preview (uses deferred formData for responsive typing) */}
          <WriteupPreview
            formData={deferredFormData}
            youths={youths}
            offenseCategories={offenseCategories}
            residentResponses={residentResponses}
            boardOutcomes={boardOutcomes}
            staff={staff}
            theme={theme}
            pdfUrl={pdfUrl}
          />
        </Grid>
      </DialogContent>

      <DialogActions sx={{ p: 2, justifyContent: 'space-between' }}>
        <Button onClick={onClose}>Cancel</Button>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {activeStep > 0 && (
            <Button onClick={handleBack}>Back</Button>
          )}
          {activeStep < STEPS.length - 1 ? (
            <Button variant="contained" onClick={handleNext}>Next</Button>
          ) : (
            <Button
              onClick={handleSave}
              variant="contained"
              color="primary"
              disabled={saving}
            >
              {saving ? <CircularProgress size={20} /> : editingWriteup ? 'Update' : 'Create'}
            </Button>
          )}
        </Box>
      </DialogActions>
    </Dialog>
  )
})
WriteupDialog.displayName = 'WriteupDialog'

const Writeups: React.FC = () => {
  const { confirm, ConfirmDialogComponent } = useConfirmDialog()
  const theme = useTheme()
  const queryClient = useQueryClient()
  
  // React Query hooks — replaces 6 useState + useEffect + loadAllData
  const { data: youths = [], isLoading: loadingYouth } = useYouth()
  const { data: staff = [] } = useStaff()
  const { data: offenseCategories = [] } = useOffenseCategoriesQuery()
  const { data: residentResponses = [] } = useResidentResponsesQuery()
  const { data: boardOutcomes = [] } = useBoardOutcomesQuery()
  const { data: recentWriteups = [], isLoading: loadingWriteups } = useWriteupsQuery()
  const { data: pendingBoardWriteups = [], isLoading: loadingPending } = useWriteupsQuery({ status: 'Pending_Board_Review' })
  const { data: statusCounts = {} } = useWriteupStatusCounts()
  const loading = loadingYouth || loadingWriteups || loadingPending

  // Merge recent writeups with all pending-board writeups (deduplicate by id)
  const writeups = useMemo(() => {
    const seen = new Set(recentWriteups.map(w => w.id))
    const extra = pendingBoardWriteups.filter(w => !seen.has(w.id))
    return [...recentWriteups, ...extra]
  }, [recentWriteups, pendingBoardWriteups])

  // UI State
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [openDialog, setOpenDialog] = useState(false)
  const [editingWriteup, setEditingWriteup] = useState<WriteupDetail | null>(null)
  const [filterState, setFilterState] = usePersistedFilters('writeups', {
    filterStatus: 'all',
    filterCategoryType: '',
    filterTBD: false,
  })
  const filterStatus = filterState.filterStatus
  const filterCategoryType = filterState.filterCategoryType
  const setFilterStatus = (v: string) => setFilterState({ filterStatus: v })
  const setFilterCategoryType = (v: string) => setFilterState({ filterCategoryType: v })
  const [activeTab, setActiveTab] = useState<number>(0)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())

  // PDF Upload State
  const [selectedPDFFile, setSelectedPDFFile] = useState<File | null>(null)
  const [pdfFileName, setPDFFileName] = useState<string | null>(null)
  const [pdfValidating, setPDFValidating] = useState(false)
  const [pdfPageCount, setPDFPageCount] = useState<number | null>(null)
  const [pdfSplitting, setPDFSplitting] = useState(false)

  const handleOpenDialog = (writeup?: WriteupDetail) => {
    if (writeup) {
      setEditingWriteup(writeup)
    } else {
      setEditingWriteup(null)
    }
    setOpenDialog(true)
  }

  const handleCloseDialog = useCallback(() => {
    setOpenDialog(false)
    setEditingWriteup(null)
  }, [])

  const handleDialogSave = useCallback(async (formData: FormData, isEdit: boolean) => {
    const submitData: Record<string, unknown> = {
      youth_id: formData.youth_id,
      offense_category_id: formData.offense_category_id,
      incident_date: `${formData.incident_date}T${formData.incident_time}:00`,
      incident_time: formData.incident_time,
      incident_location: formData.incident_location,
      incident_description: formData.incident_description,
      youth_statement: formData.youth_statement || null,
      issuing_staff_id: formData.issuing_staff_id || null,
      issuing_staff_name: formData.issuing_staff_name || null,
      status: formData.status,
    }

    if (formData.resident_response_id) {
      submitData.resident_response_id = formData.resident_response_id
    }
    if (formData.board_hearing_conducted) {
      submitData.board_hearing_conducted = true
      submitData.board_hearing_date = formData.board_hearing_date ? `${formData.board_hearing_date}T00:00:00` : null
      submitData.board_notes = formData.board_notes || null
      if (formData.board_outcome_id) {
        submitData.board_outcome_id = formData.board_outcome_id
      }
    }

    if (isEdit && editingWriteup) {
      await apiClient.put(`/writeups/${editingWriteup.id}`, submitData)
      setSuccess('Writeup updated successfully')
    } else {
      await apiClient.post('/writeups/', submitData)
      setSuccess('Writeup created successfully')
    }

    queryClient.invalidateQueries({ queryKey: ['writeups'] })
    handleCloseDialog()
    setTimeout(() => setSuccess(null), 3000)
  }, [editingWriteup, handleCloseDialog, queryClient])

  const handleDeleteWriteup = async (id: number) => {
    const ok = await confirm({ title: 'Delete Writeup', message: 'Are you sure you want to delete this writeup?' })
    if (!ok) return

    try {
      await apiClient.delete(`/writeups/${id}`)
      setSuccess('Writeup deleted successfully')
      queryClient.invalidateQueries({ queryKey: ['writeups'] })
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to delete writeup'))
    }
  }

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredWriteups.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filteredWriteups.map((w) => w.id)))
    }
  }

  const handleBulkDelete = async () => {
    const ok = await confirm({ title: 'Delete Writeups', message: `Delete ${selectedIds.size} selected writeup(s)?` })
    if (!ok) return
    try {
      await Promise.all(Array.from(selectedIds).map((id) => apiClient.delete(`/writeups/${id}`)))
      setSuccess(`Deleted ${selectedIds.size} writeup(s)`)
      setSelectedIds(new Set())
      queryClient.invalidateQueries({ queryKey: ['writeups'] })
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to delete some writeups'))
    }
  }

  const handleBulkStatusChange = async (status: string) => {
    try {
      await Promise.all(
        Array.from(selectedIds).map((id) => apiClient.put(`/writeups/${id}`, { status }))
      )
      setSuccess(`Updated ${selectedIds.size} writeup(s) to ${status}`)
      setSelectedIds(new Set())
      queryClient.invalidateQueries({ queryKey: ['writeups'] })
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to update some writeups'))
    }
  }

  const handlePDFSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      if (file.type !== 'application/pdf') {
        setError('Please select a valid PDF file')
        return
      }
      setSelectedPDFFile(file)
      setError(null)
    }
  }

  const handleValidatePDF = async () => {
    if (!selectedPDFFile) {
      setError('Please select a PDF file first')
      return
    }

    setPDFValidating(true)
    setError(null)

    try {
      const response = await apiClient.uploadPDF(selectedPDFFile)
      setPDFFileName(response.data.filename)
      setPDFPageCount(response.data.page_count)
      setSuccess(`PDF uploaded successfully! (${response.data.page_count} pages)`)
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: unknown) {
      const errorMsg = getErrorMessage(err, 'Failed to validate PDF')
      setError(errorMsg)
    } finally {
      setPDFValidating(false)
    }
  }

  const handleSplitPDF = async () => {
    if (!pdfFileName) {
      setError('Please validate a PDF first')
      return
    }

    setPDFSplitting(true)
    setError(null)

    try {
      const response = await apiClient.splitPDF(pdfFileName)
      setSuccess(`Successfully created ${response.data.writeup_count} draft writeup(s)`)
      
      // Reset PDF upload
      setSelectedPDFFile(null)
      setPDFFileName(null)
      setPDFPageCount(null)
      
      // Reload data and switch to writeups tab
      queryClient.invalidateQueries({ queryKey: ['writeups'] })
      setActiveTab(1)
      
      setTimeout(() => setSuccess(null), 5000)
    } catch (err: unknown) {
      const errorMsg = getErrorMessage(err, 'Failed to split PDF')
      setError(errorMsg)
    } finally {
      setPDFSplitting(false)
    }
  }

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue)
  }

  // Helper functions

  const getOffenseName = (categoryId: number) => {
    const category = offenseCategories.find(c => c.id === categoryId)
    return category ? category.category_name : 'Unknown'
  }

  const getOffensePoints = (categoryId: number) => {
    const category = offenseCategories.find(c => c.id === categoryId)
    return category ? category.points : 0
  }

  // Memoize filtered writeups and counts to avoid recalculating on every render
  const filterTBD = filterState.filterTBD
  const setFilterTBD = (v: boolean) => setFilterState({ filterTBD: v })

  const filteredWriteups = useMemo(() => writeups.filter(w => {
    if (filterStatus !== 'all' && w.status !== filterStatus) return false
    if (filterCategoryType) {
      const category = offenseCategories.find(c => c.id === w.offense_category_id)
      if (category?.category_type !== filterCategoryType) return false
    }
    if (filterTBD && w.incident_description?.trim().toUpperCase() !== 'TBD') return false
    return true
  }), [writeups, filterStatus, filterCategoryType, offenseCategories, filterTBD])

  const draftCount = statusCounts['Draft'] ?? 0
  const boardWaitingCount = statusCounts['Pending_Board_Review'] ?? 0

  if (loading && writeups.length === 0) {
    return <PageSkeleton variant="table" />
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
            Incident Writeups
          </Typography>
          <Chip
            label={`Drafts: ${draftCount}`}
            color="warning"
            variant="filled"
            size="medium"
            sx={{ fontWeight: 600, fontSize: '0.9rem' }}
          />
          <Chip
            label={`Board Waiting: ${boardWaitingCount}`}
            color="error"
            variant="filled"
            size="medium"
            sx={{ fontWeight: 600, fontSize: '0.9rem' }}
          />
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

      {/* Tabs */}
      <Card sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          aria-label="writeups tabs"
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab label="📄 Upload & Process PDF" />
          <Tab label="📋 Writeups" />
        </Tabs>

        {/* Tab 0: PDF Upload */}
        {activeTab === 0 && (
          <Box sx={{ p: 3 }}>
            <Card sx={{ p: 3, backgroundColor: theme.palette.background.default }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Upload Incident Report PDF
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
                Upload a multi-page PDF to automatically create draft writeups. The PDF should have one writeup per 2 pages.
              </Typography>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {/* File Input */}
                <Box sx={{ p: 2, border: '2px dashed', borderColor: 'primary.main', borderRadius: 1, textAlign: 'center', backgroundColor: 'action.hover' }}>
                  <Input
                    type="file"
                    inputProps={{ accept: '.pdf' }}
                    onChange={handlePDFSelected}
                    disabled={pdfValidating}
                    sx={{ mb: 1 }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    PDF format only (.pdf)
                  </Typography>
                  {selectedPDFFile && (
                    <Typography variant="body2" sx={{ mt: 1, color: 'success.main' }}>
                      ✓ Selected: {selectedPDFFile.name}
                    </Typography>
                  )}
                </Box>

                {/* Validate Button */}
                {!pdfFileName && (
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<CloudUploadIcon />}
                    onClick={handleValidatePDF}
                    disabled={!selectedPDFFile || pdfValidating}
                    fullWidth
                  >
                    {pdfValidating ? <CircularProgress size={24} /> : 'Validate & Upload PDF'}
                  </Button>
                )}

                {/* Validation Results */}
                {pdfFileName && !pdfSplitting && (
                  <Card sx={{ p: 2, backgroundColor: 'success.light', border: '1px solid', borderColor: 'success.main' }}>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>✓ PDF Validated Successfully</strong>
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                      Pages: {pdfPageCount} | Writeups to Create: {Math.floor((pdfPageCount || 0) / 2)}
                    </Typography>

                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button
                        variant="contained"
                        color="success"
                        onClick={handleSplitPDF}
                        disabled={pdfSplitting}
                      >
                        {pdfSplitting ? (
                          <>
                            <CircularProgress size={20} sx={{ mr: 1 }} />
                            Processing...
                          </>
                        ) : (
                          'Create Writeups'
                        )}
                      </Button>
                      <Button
                        variant="outlined"
                        onClick={() => {
                          setSelectedPDFFile(null)
                          setPDFFileName(null)
                          setPDFPageCount(null)
                        }}
                      >
                        Clear
                      </Button>
                    </Box>
                  </Card>
                )}

                {pdfSplitting && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, backgroundColor: 'info.light', borderRadius: 1 }}>
                    <CircularProgress size={24} />
                    <Typography variant="body2">Processing PDF and creating writeups...</Typography>
                  </Box>
                )}
              </Box>
            </Card>
          </Box>
        )}

        {/* Tab 1: Writeups List */}
        {activeTab === 1 && (
          <Box sx={{ p: 3 }}>
            <Box sx={{ mb: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                variant="contained"
                color="primary"
                startIcon={<AddIcon />}
                onClick={() => handleOpenDialog()}
              >
                New Writeup
              </Button>
            </Box>

            {/* Statistics Cards */}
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
                    {writeups.filter(w => {
                      const cat = offenseCategories.find(c => c.id === w.offense_category_id)
                      return cat?.category_type === 'Minor Offense'
                    }).length}
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h6" color="textSecondary">
                    Major Offenses
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'warning.main' }}>
                    {writeups.filter(w => {
                      const cat = offenseCategories.find(c => c.id === w.offense_category_id)
                      return cat?.category_type === 'Major Offense'
                    }).length}
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h6" color="textSecondary">
                    SIR Offenses
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'error.main' }}>
                    {writeups.filter(w => {
                      const cat = offenseCategories.find(c => c.id === w.offense_category_id)
                      return cat?.category_type === 'Major Offense SIR'
                    }).length}
                  </Typography>
                </Paper>
              </Grid>
            </Grid>

            {/* Filters */}
            <Card sx={{ mb: 3, p: 2 }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <FormControl sx={{ minWidth: 200 }}>
                  <FormLabel sx={{ mb: 1, fontSize: '0.9rem' }}>Status</FormLabel>
                  <Select
                    size="small"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <MenuItem value="all">All Statuses</MenuItem>
                    <MenuItem value="Draft">Draft</MenuItem>
                    <MenuItem value="Submitted">Submitted</MenuItem>
                    <MenuItem value="Pending_Board_Review">Pending Board Review</MenuItem>
                    <MenuItem value="Closed">Closed</MenuItem>
                  </Select>
                </FormControl>

                <FormControl sx={{ minWidth: 200 }}>
                  <FormLabel sx={{ mb: 1, fontSize: '0.9rem' }}>Offense Type</FormLabel>
                  <Select
                    size="small"
                    value={filterCategoryType}
                    onChange={(e) => setFilterCategoryType(e.target.value)}
                  >
                    <MenuItem value="">All Types</MenuItem>
                    <MenuItem value="Minor Offense">Minor Offense</MenuItem>
                    <MenuItem value="Major Offense">Major Offense</MenuItem>
                    <MenuItem value="Major Offense SIR">Major Offense SIR</MenuItem>
                  </Select>
                </FormControl>

                <Box sx={{ display: 'flex', alignItems: 'flex-end', pb: 0.5 }}>
                  <Chip
                    label={`Needs Description${filterTBD ? ` (${writeups.filter(w => w.incident_description?.trim().toUpperCase() === 'TBD').length})` : ''}`}
                    color={filterTBD ? 'warning' : 'default'}
                    variant={filterTBD ? 'filled' : 'outlined'}
                    onClick={() => setFilterTBD(!filterTBD)}
                    sx={{ cursor: 'pointer', fontWeight: filterTBD ? 600 : 400 }}
                  />
                </Box>
              </Box>
            </Card>

            {/* Bulk Action Bar */}
            {selectedIds.size > 0 && (
              <Toolbar
                sx={{
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  borderRadius: 1,
                  mb: 1,
                  minHeight: '48px !important',
                  px: 2,
                  display: 'flex',
                  gap: 1,
                }}
              >
                <Typography sx={{ flex: 1 }}>{selectedIds.size} selected</Typography>
                <Button size="small" variant="outlined" color="inherit" onClick={() => handleBulkStatusChange('Submitted')}>
                  Mark Submitted
                </Button>
                <Button size="small" variant="outlined" color="inherit" onClick={() => handleBulkStatusChange('Closed')}>
                  Mark Closed
                </Button>
                <Button size="small" variant="outlined" color="inherit" onClick={handleBulkDelete}>
                  Delete Selected
                </Button>
                <Button size="small" variant="outlined" color="inherit" onClick={() => setSelectedIds(new Set())}>
                  Clear
                </Button>
              </Toolbar>
            )}

            {/* Writeups Table */}
            <Card>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow sx={{ backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[700] : theme.palette.grey[100] }}>
                <TableCell padding="checkbox">
                  <Checkbox
                    indeterminate={selectedIds.size > 0 && selectedIds.size < filteredWriteups.length}
                    checked={filteredWriteups.length > 0 && selectedIds.size === filteredWriteups.length}
                    onChange={toggleSelectAll}
                    aria-label="Select all writeups"
                    sx={{ color: 'inherit' }}
                  />
                </TableCell>
                <TableCell>Youth</TableCell>
                <TableCell>Offense</TableCell>
                <TableCell align="center">Points</TableCell>
                <TableCell>Incident Date</TableCell>
                <TableCell>Location</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredWriteups.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 3 }}>
                    <Typography color="textSecondary">No writeups found</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredWriteups.map((writeup) => (
                  <TableRow key={writeup.id} hover selected={selectedIds.has(writeup.id)}>
                    <TableCell padding="checkbox">
                      <Checkbox
                        checked={selectedIds.has(writeup.id)}
                        onChange={() => toggleSelect(writeup.id)}
                        aria-label={`Select writeup ${writeup.id}`}
                      />
                    </TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>
                      {(() => {
                        const y = youths.find((yy: Youth) => yy.id === writeup.youth_id)
                        return y ? (
                          <YouthQuickPreview youth={y}>
                            <span>{y.first_name} {y.last_name}</span>
                          </YouthQuickPreview>
                        ) : 'Unknown'
                      })()}
                    </TableCell>
                    <TableCell>{getOffenseName(writeup.offense_category_id ?? 0)}</TableCell>
                    <TableCell align="center">
                      <Chip
                        label={getOffensePoints(writeup.offense_category_id ?? 0)}
                        size="small"
                        variant="outlined"
                        color={
                          getOffensePoints(writeup.offense_category_id ?? 0) === 25 ? 'info' :
                          getOffensePoints(writeup.offense_category_id ?? 0) === 100 && offenseCategories.find(c => c.id === writeup.offense_category_id)?.category_type === 'Major Offense' ? 'warning' :
                          'error'
                        }
                      />
                    </TableCell>
                    <TableCell>
                      {writeup.incident_date ? new Date(writeup.incident_date).toLocaleDateString() : '—'}
                    </TableCell>
                    <TableCell>{writeup.incident_location}</TableCell>
                    <TableCell>
                      <Chip
                        label={writeup.status}
                        size="small"
                        variant="outlined"
                        color={writeup.status === 'Draft' ? 'default' : writeup.status === 'Closed' ? 'success' : 'primary'}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Button
                        size="small"
                        startIcon={<EditIcon />}
                        onClick={() => handleOpenDialog(writeup as WriteupDetail)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="small"
                        color="error"
                        startIcon={<DeleteIcon />}
                        onClick={() => handleDeleteWriteup(writeup.id)}
                      >
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
            </Box>
        )}
      </Card>

      {/* Create/Edit Dialog */}
      <WriteupDialog
        open={openDialog}
        editingWriteup={editingWriteup}
        youths={youths}
        staff={staff}
        offenseCategories={offenseCategories}
        residentResponses={residentResponses}
        boardOutcomes={boardOutcomes}
        onClose={handleCloseDialog}
        onSave={handleDialogSave}
      />
      {ConfirmDialogComponent}
    </Box>
  )
}

export default Writeups