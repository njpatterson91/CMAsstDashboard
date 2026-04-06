// YouthTracking.tsx - Migrated to React Query + Extracted Components
// BEFORE: 875 lines | AFTER: ~250 lines (71% reduction)

import React, { useState } from 'react'
import { Box, Typography, Button, Card, Alert, CircularProgress, TextField, Dialog, DialogTitle, DialogContent, Grid, Chip, IconButton, FormControlLabel, Switch, ToggleButtonGroup, ToggleButton } from '@mui/material'
import { Add as AddIcon, Refresh as RefreshIcon, Close as CloseIcon, SortByAlpha as SortIcon } from '@mui/icons-material'
import { useTheme } from '@mui/material/styles'
import { useYouth } from '../hooks/queries/useYouth'
import { useStaff } from '../hooks/queries/useStaff'
import { useJSWList } from '../hooks/queries/useStaff'
import { useWriteups } from '../hooks/queries/useWriteups'
import { useDeleteYouth, useUpdateYouth } from '../hooks/mutations/useYouthMutations'
import { YouthTable } from '../components/youth/YouthTable'
import { YouthFormDialog } from '../components/youth/YouthFormDialog'
import { apiClient, API_BASE_URL } from '../services/api'
import { getYouthName } from '../utils/nameHelpers'
import { getErrorMessage } from '../utils/errorHandler'
import type { Youth, Writeup } from '../types'
import { usePersistedFilters } from '../hooks/usePersistedFilters'
import { useConfirmDialog } from '../hooks/useConfirmDialog'

const YouthTracking: React.FC = () => {
  // State for showing dismissed youth
  const [showDismissed, setShowDismissed] = useState(false)
  
  // React Query hooks - automatic caching and refetching
  const { data: youth = [], isLoading, error: queryError, refetch } = useYouth(showDismissed)
  const { data: staff = [] } = useStaff()
  const { data: allWriteups = [] } = useWriteups()
  const { data: jsws = [] } = useJSWList()
  
  // Mutations
  const deleteYouth = useDeleteYouth()
  const updateYouth = useUpdateYouth()

  // Filter / sort state
  const [trackingFilters, setTrackingFilters] = usePersistedFilters('youth-tracking', {
    securityFilter: 'all',
    searchQuery: '',
  })
  const securityFilter = trackingFilters.securityFilter
  const searchQuery = trackingFilters.searchQuery
  const setSecurityFilter = (v: string) => setTrackingFilters({ securityFilter: v })
  const setSearchQuery = (v: string) => setTrackingFilters({ searchQuery: v })
  const [sortAlpha, setSortAlpha] = useState<'asc' | 'desc' | ''>('')

  const [localError, setLocalError] = useState('')
  const [openDialog, setOpenDialog] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string>('')
  const [expandedYouthId, setExpandedYouthId] = useState<number | null>(null)
  const [selectedWriteup, setSelectedWriteup] = useState<Writeup | null>(null)
  const [openWriteupDialog, setOpenWriteupDialog] = useState(false)
  
  const theme = useTheme()
  const { confirm, ConfirmDialogComponent } = useConfirmDialog()
  
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    date_of_arrival: '',
    security_level: 'Hardware Secure',
    jsw_id: '',
    case_manager_id: '',
    therapist_id: '',
    status: '0',
    phase: '',
    date_off_red: '',
    phase_freeze: false,
    phase_freeze_date: '',
  })

  const handleOpenDialog = (youthRecord?: Youth) => {
    if (youthRecord) {
      setEditingId(youthRecord.id)
      setFormData({
        first_name: youthRecord.first_name,
        last_name: youthRecord.last_name,
        date_of_birth: youthRecord.date_of_birth?.split('T')[0] || '',
        date_of_arrival: youthRecord.date_of_arrival?.split('T')[0] || '',
        security_level: youthRecord.security_level || 'Hardware Secure',
        jsw_id: youthRecord.jsw_id?.toString() || '',
        case_manager_id: youthRecord.case_manager_id?.toString() || '',
        therapist_id: youthRecord.therapist_id?.toString() || '',
        status: youthRecord.status?.toString() || '0',
        phase: youthRecord.phase || '',
        date_off_red: youthRecord.date_off_red || '',
        phase_freeze: youthRecord.phase_freeze || false,
        phase_freeze_date: youthRecord.phase_freeze_date || '',
      })
      setPhotoPreview(youthRecord.photo_path || '')
    } else {
      setEditingId(null)
      setFormData({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        date_of_arrival: '',
        security_level: 'Hardware Secure',
        jsw_id: '',
        case_manager_id: '',
        therapist_id: '',
        status: '0',
        phase: '',
        date_off_red: '',
        phase_freeze: false,
        phase_freeze_date: '',
      })
      setPhotoPreview('')
    }
    setPhotoFile(null)
    setOpenDialog(true)
  }

  const handleCloseDialog = () => {
    setOpenDialog(false)
    setEditingId(null)
    setPhotoFile(null)
    setPhotoPreview('')
  }

  const handleSave = async () => {
    if (!formData.first_name.trim() || !formData.last_name.trim()) {
      setLocalError('First name and last name are required')
      return
    }

    try {
      // Prepare JSON data for youth creation/update
      const youthData: Record<string, string | number | boolean | null> = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        security_level: formData.security_level,
        status: parseInt(formData.status),
      }
      
      // Add optional fields only if they have values
      if (formData.date_of_birth) youthData.date_of_birth = formData.date_of_birth
      if (formData.date_of_arrival) youthData.date_of_arrival = formData.date_of_arrival
      if (formData.jsw_id) youthData.jsw_id = parseInt(formData.jsw_id)
      if (formData.case_manager_id) youthData.case_manager_id = parseInt(formData.case_manager_id)
      if (formData.therapist_id) youthData.therapist_id = parseInt(formData.therapist_id)

      // Phase tracking fields
      youthData.phase = formData.phase || null
      youthData.date_off_red = formData.date_off_red || null
      youthData.phase_freeze = formData.phase_freeze
      youthData.phase_freeze_date = formData.phase_freeze_date || null

      let youthId: number

      if (editingId) {
        // Update existing youth
        await apiClient.put(`/youth/${editingId}`, youthData)
        youthId = editingId
      } else {
        // Create new youth
        const response = await apiClient.post<Youth>('/youth/', youthData)
        youthId = response.data.id
      }

      // Upload photo separately if provided
      if (photoFile) {
        const photoFormData = new FormData()
        photoFormData.append('file', photoFile)
        await apiClient.post(`/youth/${youthId}/photo`, photoFormData)
      }

      handleCloseDialog()
      refetch() // Refresh the youth list
    } catch (err: unknown) {
      console.error('Error saving youth:', err)
      setLocalError(getErrorMessage(err, 'Failed to save youth'))
    }
  }

  const handleDelete = async (id: number) => {
    const ok = await confirm({ title: 'Delete Youth Record', message: 'Are you sure you want to delete this youth record?' })
    if (!ok) return
    
    try {
      await deleteYouth.mutateAsync(id)
    } catch (err: unknown) {
      setLocalError(getErrorMessage(err, 'Failed to delete youth'))
    }
  }

  const handlePhotoChange = (file: File | null) => {
    setPhotoFile(file)
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => setPhotoPreview(reader.result as string)
      reader.readAsDataURL(file)
    } else {
      setPhotoPreview('')
    }
  }

  const handleFormChange = (key: string, value: string) => {
    if (key === 'phase_freeze') {
      setFormData({ ...formData, [key]: value === 'true' })
    } else {
      setFormData({ ...formData, [key]: value })
    }
  }

  const handleToggleExpand = (youthId: number) => {
    setExpandedYouthId(expandedYouthId === youthId ? null : youthId)
  }

  const handleWriteupClick = (writeup: Writeup) => {
    setSelectedWriteup(writeup)
    setOpenWriteupDialog(true)
  }

  const handleCloseWriteupDialog = () => {
    setOpenWriteupDialog(false)
    setSelectedWriteup(null)
  }

  const handleToggleStatus = async (youthRecord: Youth) => {
    const newStatus = youthRecord.status === 0 ? 1 : 0
    try {
      await updateYouth.mutateAsync({ id: youthRecord.id, status: newStatus })
    } catch (err: unknown) {
      setLocalError(getErrorMessage(err, 'Failed to update status'))
    }
  }

  // Filter youth by search query and security level, then sort
  const filteredYouth = youth
    .filter((y) => {
      const fullName = `${y.first_name} ${y.last_name}`.toLowerCase()
      if (!fullName.includes(searchQuery.toLowerCase())) return false
      if (securityFilter !== 'all' && y.security_level !== securityFilter) return false
      return true
    })
    .sort((a, b) => {
      if (!sortAlpha) return 0
      const nameA = `${a.last_name} ${a.first_name}`.toLowerCase()
      const nameB = `${b.last_name} ${b.first_name}`.toLowerCase()
      return sortAlpha === 'asc' ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA)
    })

  // Render expanded content (writeup history)
  const renderExpandedContent = (youthId: number) => {
    const youthWriteups = allWriteups.filter((w) => w.youth_id === youthId)
    
    if (youthWriteups.length === 0) {
      return <Typography color="textSecondary">No writeups for this youth</Typography>
    }

    return (
      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
          Writeup History ({youthWriteups.length})
        </Typography>
        {youthWriteups.slice(0, 5).map((writeup) => (
          <Card 
            key={writeup.id} 
            sx={{ 
              p: 1, 
              mb: 1, 
              backgroundColor: 'background.paper',
              cursor: 'pointer',
              '&:hover': {
                backgroundColor: 'action.hover',
              }
            }}
            onClick={() => handleWriteupClick(writeup)}
          >
            <Typography variant="body2">
              <strong>{writeup.incident_date ? new Date(writeup.incident_date).toLocaleDateString() : 'N/A'}</strong> - {writeup.status}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {writeup.incident_location}
            </Typography>
          </Card>
        ))}
      </Box>
    )
  }

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <CircularProgress />
      </Box>
    )
  }

  const errorMessage = queryError instanceof Error ? queryError.message : localError

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
          Youth Tracking
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <FormControlLabel
            control={
              <Switch
                checked={showDismissed}
                onChange={(e) => setShowDismissed(e.target.checked)}
                color="primary"
              />
            }
            label="Show Dismissed"
          />
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => refetch()}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
          >
            Add Youth
          </Button>
        </Box>
      </Box>

      {errorMessage && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setLocalError('')}>
          {errorMessage}
        </Alert>
      )}

      {showDismissed && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Showing all youth including dismissed. Total: {youth.length}
        </Alert>
      )}

      {/* Search & Filters */}
      <Card sx={{ mb: 3, p: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <TextField
            placeholder="Search youth by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={{ flex: 1, minWidth: 200 }}
          />
          <ToggleButtonGroup
            value={securityFilter}
            exclusive
            onChange={(_, val) => val && setSecurityFilter(val)}
            size="small"
          >
            <ToggleButton value="all">All</ToggleButton>
            <ToggleButton value="Staff Secure">Staff Secure</ToggleButton>
            <ToggleButton value="Hardware Secure">Hardware Secure</ToggleButton>
          </ToggleButtonGroup>
          <ToggleButtonGroup
            value={sortAlpha}
            exclusive
            onChange={(_, val) => setSortAlpha(val || '')}
            size="small"
          >
            <ToggleButton value="asc" title="Sort A → Z">
              <SortIcon sx={{ fontSize: 18, mr: 0.5 }} /> A→Z
            </ToggleButton>
            <ToggleButton value="desc" title="Sort Z → A">
              <SortIcon sx={{ fontSize: 18, mr: 0.5 }} /> Z→A
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Card>

      {/* Youth Table - Extracted Component */}
      <Card>
        <YouthTable
          youth={filteredYouth}
          staff={staff}
          jsws={jsws}
          expandedYouthId={expandedYouthId}
          onEdit={handleOpenDialog}
          onDelete={handleDelete}
          onToggleExpand={handleToggleExpand}
          onToggleStatus={handleToggleStatus}
          renderExpandedContent={renderExpandedContent}
        />
      </Card>

      {/* Youth Form Dialog - Extracted Component */}
      <YouthFormDialog
        open={openDialog}
        editingId={editingId}
        formData={formData}
        staff={staff}
        jsws={jsws}
        photoPreview={photoPreview}
        onClose={handleCloseDialog}
        onSave={handleSave}
        onChange={handleFormChange}
        onPhotoChange={handlePhotoChange}
      />

      {/* Writeup Details Dialog */}
      <Dialog 
        open={openWriteupDialog} 
        onClose={handleCloseWriteupDialog} 
        maxWidth="lg" 
        fullWidth
        PaperProps={{
          sx: { height: '90vh' }
        }}
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">
              Writeup #{selectedWriteup?.id} - {selectedWriteup?.youth_id ? getYouthName(youth, selectedWriteup.youth_id) : 'Unknown Youth'}
            </Typography>
            <IconButton onClick={handleCloseWriteupDialog} size="small" aria-label="Close writeup dialog">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 0, height: 'calc(90vh - 120px)' }}>
          {selectedWriteup ? (
            <Grid container sx={{ height: '100%' }}>
              {/* Left Side: Writeup Details */}
              <Grid item xs={12} md={5} sx={{ p: 3, overflowY: 'auto', borderRight: '1px solid', borderColor: 'divider' }}>
                <Typography variant="h6" sx={{ mb: 2 }}>Writeup Details</Typography>
                
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" color="textSecondary">Status</Typography>
                  <Chip 
                    label={selectedWriteup.status} 
                    color={
                      selectedWriteup.status === 'Completed' ? 'success' : 
                      selectedWriteup.status === 'Draft' ? 'default' : 
                      'primary'
                    }
                    sx={{ mt: 0.5 }}
                  />
                </Box>

                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" color="textSecondary">Incident Date</Typography>
                  <Typography variant="body1">
                    {selectedWriteup.incident_date ? new Date(selectedWriteup.incident_date + 'T00:00:00').toLocaleDateString() : 'N/A'}
                  </Typography>
                </Box>

                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" color="textSecondary">Incident Time</Typography>
                  <Typography variant="body1">{selectedWriteup.incident_time || 'N/A'}</Typography>
                </Box>

                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" color="textSecondary">Location</Typography>
                  <Typography variant="body1">{selectedWriteup.incident_location || 'N/A'}</Typography>
                </Box>

                {selectedWriteup.incident_description && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" color="textSecondary">Description</Typography>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                      {selectedWriteup.incident_description}
                    </Typography>
                  </Box>
                )}

                {selectedWriteup.youth_statement && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" color="textSecondary">Youth Statement</Typography>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                      {selectedWriteup.youth_statement}
                    </Typography>
                  </Box>
                )}

                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" color="textSecondary">Staff</Typography>
                  <Typography variant="body1">{selectedWriteup.issuing_staff_name || 'N/A'}</Typography>
                </Box>

                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" color="textSecondary">Created</Typography>
                  <Typography variant="body2">
                    {selectedWriteup.date_created ? new Date(selectedWriteup.date_created).toLocaleString() : 'N/A'}
                  </Typography>
                </Box>
              </Grid>

              {/* Right Side: PDF Preview */}
              <Grid item xs={12} md={7} sx={{ backgroundColor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.100' }}>
                <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', p: 2 }}>
                  <Typography variant="h6" sx={{ mb: 2 }}>PDF Preview</Typography>
                  {selectedWriteup.pdf_filename ? (
                    <Box sx={{ flexGrow: 1, minHeight: 0 }}>
                      <iframe
                        src={`${API_BASE_URL}/writeups/pdf/${selectedWriteup.id}?token=${localStorage.getItem('auth_token') || ''}#toolbar=0`}
                        style={{
                          width: '100%',
                          height: '100%',
                          border: '1px solid',
                          borderColor: theme.palette.divider,
                          borderRadius: '4px',
                        }}
                        title="Writeup PDF"
                      />
                    </Box>
                  ) : (
                    <Box sx={{ 
                      flexGrow: 1, 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      color: 'text.secondary'
                    }}>
                      <Typography>No PDF available for this writeup</Typography>
                    </Box>
                  )}
                </Box>
              </Grid>
            </Grid>
          ) : null}
        </DialogContent>
      </Dialog>
      {ConfirmDialogComponent}
    </Box>
  )
}

export default YouthTracking
