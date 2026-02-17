import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Button,
  Card,
  TextField,
  Alert,
  CircularProgress,
  Table,
  TableContainer,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Select,
  MenuItem,
  FormControl,
  FormLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Chip,
  IconButton,
  Autocomplete,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  Phone as PhoneIcon,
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
  notes?: string
  is_active: boolean
  date_created: string
  date_modified: string
}

const ApprovedVisitors: React.FC = () => {
  const theme = useTheme()

  // Data loading
  const [youths, setYouths] = useState<Youth[]>([])
  const [visitors, setVisitors] = useState<ApprovedVisitor[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // UI State
  const [openDialog, setOpenDialog] = useState(false)
  const [editingVisitor, setEditingVisitor] = useState<ApprovedVisitor | null>(null)
  const [filterYouth, setFilterYouth] = useState<Youth | null>(null)

  // Form State (for editing single visitor)
  const [formData, setFormData] = useState({
    youth_id: 0,
    first_name: '',
    last_name: '',
    relation_to_youth: '',
    phone: '',
    notes: '',
    is_active: true,
  })

  // Bulk Add State (for adding multiple visitors)
  const [bulkVisitors, setBulkVisitors] = useState<Array<{
    id: string // temporary ID for tracking rows
    first_name: string
    last_name: string
    relation_to_youth: string
    phone: string
    notes: string
  }>>([
    { id: '1', first_name: '', last_name: '', relation_to_youth: '', phone: '', notes: '' }
  ])

  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  // Load data on mount
  useEffect(() => {
    loadAllData()
  }, [])

  // Reload visitors when filter changes
  useEffect(() => {
    loadVisitors()
  }, [filterYouth])

  const loadAllData = async () => {
    setLoading(true)
    try {
      const [youthRes] = await Promise.all([
        apiClient.get('/youth/'),
      ])
      setYouths(youthRes.data)
      await loadVisitors()
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Failed to load data'
      setError(errorMsg)
      console.error('Error loading data:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadVisitors = async () => {
    try {
      const params: any = {}
      if (filterYouth) params.youth_id = filterYouth.id
      
      const visitorsRes = await apiClient.listApprovedVisitors(params)
      setVisitors(visitorsRes.data)
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Failed to load visitors'
      setError(errorMsg)
    }
  }

  const resetForm = () => {
    setFormData({
      youth_id: filterYouth?.id || 0,
      first_name: '',
      last_name: '',
      relation_to_youth: '',
      phone: '',
      notes: '',
      is_active: true,
    })
    setBulkVisitors([
      { id: '1', first_name: '', last_name: '', relation_to_youth: '', phone: '', notes: '' }
    ])
    setFormErrors({})
  }

  const validateForm = () => {
    const errors: Record<string, string> = {}

    if (!formData.youth_id) errors.youth_id = 'Youth is required'
    if (!formData.first_name.trim()) errors.first_name = 'First name is required'
    if (!formData.last_name.trim()) errors.last_name = 'Last name is required'
    if (!formData.relation_to_youth.trim()) errors.relation_to_youth = 'Relation is required'

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleOpenDialog = (visitor?: ApprovedVisitor) => {
    setError(null)
    setSuccess(null)
    if (visitor) {
      setEditingVisitor(visitor)
      setFormData({
        youth_id: visitor.youth_id,
        first_name: visitor.first_name,
        last_name: visitor.last_name,
        relation_to_youth: visitor.relation_to_youth,
        phone: visitor.phone || '',
        notes: visitor.notes || '',
        is_active: visitor.is_active,
      })
    } else {
      resetForm()
      setEditingVisitor(null)
    }
    setOpenDialog(true)
  }

  const handleCloseDialog = () => {
    setOpenDialog(false)
    setEditingVisitor(null)
    setSuccess(null)
    setError(null)
    resetForm()
  }

  const handleSaveVisitor = async () => {
    if (!validateForm()) {
      setError('Please fill in all required fields')
      return
    }

    setLoading(true)
    setError(null)
    try {
      await apiClient.put(`/approved-visitors/${editingVisitor!.id}`, formData)
      setSuccess('Approved visitor updated successfully')
      await loadVisitors()
      handleCloseDialog()
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Failed to save visitor'
      setError(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  const handleAddRow = () => {
    const newId = (Math.max(...bulkVisitors.map(v => parseInt(v.id)), 0) + 1).toString()
    setBulkVisitors([...bulkVisitors, { 
      id: newId, 
      first_name: '', 
      last_name: '', 
      relation_to_youth: '', 
      phone: '', 
      notes: '' 
    }])
  }

  const handleRemoveRow = (id: string) => {
    if (bulkVisitors.length === 1) {
      setError('At least one row is required')
      setTimeout(() => setError(null), 3000)
      return
    }
    setBulkVisitors(bulkVisitors.filter(v => v.id !== id))
  }

  const handleBulkVisitorChange = (id: string, field: string, value: string) => {
    setBulkVisitors(bulkVisitors.map(v => 
      v.id === id ? { ...v, [field]: value } : v
    ))
  }

  const handleSaveBulkVisitors = async () => {
    if (!filterYouth) {
      setError('Please select a youth first')
      return
    }

    // Validate that at least one visitor has required fields filled
    const validVisitors = bulkVisitors.filter(v => 
      v.first_name.trim() && v.last_name.trim() && v.relation_to_youth.trim()
    )

    if (validVisitors.length === 0) {
      setError('Please fill in at least one visitor with first name, last name, and relation')
      return
    }

    setLoading(true)
    setError(null)
    try {
      // Save all valid visitors
      const promises = validVisitors.map(visitor => 
        apiClient.post('/approved-visitors/', {
          youth_id: filterYouth.id,
          first_name: visitor.first_name,
          last_name: visitor.last_name,
          relation_to_youth: visitor.relation_to_youth,
          phone: visitor.phone || null,
          notes: visitor.notes || null,
          is_active: true,
          status: 'approved'
        })
      )
      
      await Promise.all(promises)
      setSuccess(`Successfully added ${validVisitors.length} visitor(s)`)
      await loadVisitors()
      handleCloseDialog()
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Failed to save visitors'
      setError(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteVisitor = async (id: number) => {
    if (!confirm('Are you sure you want to remove this approved visitor?')) return

    try {
      await apiClient.delete(`/approved-visitors/${id}`)
      setSuccess('Approved visitor removed successfully')
      await loadVisitors()
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Failed to delete visitor'
      setError(errorMsg)
    }
  }

  const getYouthName = (youthId: number) => {
    const youth = youths.find(y => y.id === youthId)
    return youth ? `${youth.first_name} ${youth.last_name}` : 'Unknown'
  }

  if (loading && visitors.length === 0) {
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
          Approved Visitors
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          disabled={!filterYouth}
        >
          Add Approved Visitor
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

      {/* Filter Card */}
      <Card sx={{ mb: 3, p: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Filter by Youth
        </Typography>
        <Autocomplete
          options={youths}
          getOptionLabel={(youth) => `${youth.last_name}, ${youth.first_name}`}
          value={filterYouth}
          onChange={(_, newValue) => setFilterYouth(newValue)}
          renderInput={(params) => (
            <TextField
              {...params}
              placeholder="Search for a youth..."
              variant="outlined"
            />
          )}
          isOptionEqualToValue={(option, value) => option.id === value.id}
        />
        {!filterYouth && (
          <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 1 }}>
            Select a youth to add new approved visitors
          </Typography>
        )}
      </Card>

      {/* Visitors Table */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[700] : theme.palette.grey[100] }}>
                <TableCell>Visitor Name</TableCell>
                <TableCell>Youth</TableCell>
                <TableCell>Relation</TableCell>
                <TableCell>Phone</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visitors.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                    <Typography color="textSecondary">
                      {filterYouth ? 'No approved visitors for this youth' : 'Select a youth to view approved visitors'}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                visitors.map((visitor) => (
                  <TableRow key={visitor.id} hover>
                    <TableCell sx={{ fontWeight: 500 }}>
                      {visitor.first_name} {visitor.last_name}
                    </TableCell>
                    <TableCell>{getYouthName(visitor.youth_id)}</TableCell>
                    <TableCell>{visitor.relation_to_youth}</TableCell>
                    <TableCell>
                      {visitor.phone ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <PhoneIcon fontSize="small" color="action" />
                          {visitor.phone}
                        </Box>
                      ) : (
                        <Typography variant="body2" color="textSecondary">
                          N/A
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={visitor.is_active ? 'Active' : 'Inactive'}
                        size="small"
                        color={visitor.is_active ? 'success' : 'default'}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(visitor)}
                        color="primary"
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDeleteVisitor(visitor.id)}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth={editingVisitor ? "md" : "lg"} fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="h6" component="span">
              {editingVisitor ? 'Edit Approved Visitor' : 'Add Approved Visitors'}
            </Typography>
            {!editingVisitor && filterYouth && (
              <Chip 
                label={`For: ${filterYouth.first_name} ${filterYouth.last_name}`}
                size="small" 
                color="primary" 
                sx={{ ml: 2 }}
              />
            )}
            {!editingVisitor && (
              <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 0.5 }}>
                Fill in rows and click Save to add multiple visitors at once
              </Typography>
            )}
          </Box>
          <IconButton onClick={handleCloseDialog} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          {success && openDialog && (
            <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
              {success}
            </Alert>
          )}
          {error && openDialog && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
              {error}
            </Alert>
          )}
          
          {editingVisitor ? (
            <Grid container spacing={2}>
            <Grid item xs={12}>
              <FormControl fullWidth error={!!formErrors.youth_id}>
                <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Youth *</FormLabel>
                <Select
                  value={formData.youth_id}
                  onChange={(e) => {
                    setFormData({ ...formData, youth_id: e.target.value as number })
                    setFormErrors({ ...formErrors, youth_id: '' })
                  }}
                >
                  <MenuItem value={0}>Select a youth...</MenuItem>
                  {youths.map(y => (
                    <MenuItem key={y.id} value={y.id}>
                      {y.first_name} {y.last_name}
                    </MenuItem>
                  ))}
                </Select>
                {formErrors.youth_id && (
                  <Typography variant="caption" color="error">{formErrors.youth_id}</Typography>
                )}
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="First Name *"
                value={formData.first_name}
                onChange={(e) => {
                  setFormData({ ...formData, first_name: e.target.value })
                  setFormErrors({ ...formErrors, first_name: '' })
                }}
                error={!!formErrors.first_name}
                helperText={formErrors.first_name}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Last Name *"
                value={formData.last_name}
                onChange={(e) => {
                  setFormData({ ...formData, last_name: e.target.value })
                  setFormErrors({ ...formErrors, last_name: '' })
                }}
                error={!!formErrors.last_name}
                helperText={formErrors.last_name}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Relation to Youth *"
                placeholder="e.g., Mother, Father, Grandmother, Guardian"
                value={formData.relation_to_youth}
                onChange={(e) => {
                  setFormData({ ...formData, relation_to_youth: e.target.value })
                  setFormErrors({ ...formErrors, relation_to_youth: '' })
                }}
                error={!!formErrors.relation_to_youth}
                helperText={formErrors.relation_to_youth}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Phone Number"
                placeholder="(123) 456-7890"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Notes"
                multiline
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </Grid>

            <Grid item xs={12}>
              <FormControl fullWidth>
                <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Status</FormLabel>
                <Select
                  value={formData.is_active ? 'active' : 'inactive'}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'active' })}
                >
                  <MenuItem value="active">Active</MenuItem>
                  <MenuItem value="inactive">Inactive</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
          ) : (
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="body2" color="textSecondary">
                  Fill in visitor details below. Leave rows empty to skip them.
                </Typography>
                <Button
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={handleAddRow}
                >
                  Add Row
                </Button>
              </Box>
              <TableContainer sx={{ maxHeight: 400 }}>
                <Table stickyHeader size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, minWidth: 120 }}>First Name *</TableCell>
                      <TableCell sx={{ fontWeight: 600, minWidth: 120 }}>Last Name *</TableCell>
                      <TableCell sx={{ fontWeight: 600, minWidth: 150 }}>Relation *</TableCell>
                      <TableCell sx={{ fontWeight: 600, minWidth: 120 }}>Phone</TableCell>
                      <TableCell sx={{ fontWeight: 600, minWidth: 150 }}>Notes</TableCell>
                      <TableCell sx={{ fontWeight: 600, width: 60 }}>Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {bulkVisitors.map((visitor) => (
                      <TableRow key={visitor.id}>
                        <TableCell>
                          <TextField
                            size="small"
                            fullWidth
                            value={visitor.first_name}
                            onChange={(e) => handleBulkVisitorChange(visitor.id, 'first_name', e.target.value)}
                            placeholder="First name"
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            fullWidth
                            value={visitor.last_name}
                            onChange={(e) => handleBulkVisitorChange(visitor.id, 'last_name', e.target.value)}
                            placeholder="Last name"
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            fullWidth
                            value={visitor.relation_to_youth}
                            onChange={(e) => handleBulkVisitorChange(visitor.id, 'relation_to_youth', e.target.value)}
                            placeholder="Mother, Father, etc."
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            fullWidth
                            value={visitor.phone}
                            onChange={(e) => handleBulkVisitorChange(visitor.id, 'phone', e.target.value)}
                            placeholder="(123) 456-7890"
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            fullWidth
                            value={visitor.notes}
                            onChange={(e) => handleBulkVisitorChange(visitor.id, 'notes', e.target.value)}
                            placeholder="Optional notes"
                          />
                        </TableCell>
                        <TableCell>
                          <IconButton
                            size="small"
                            onClick={() => handleRemoveRow(visitor.id)}
                            color="error"
                            title="Remove row"
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            onClick={editingVisitor ? handleSaveVisitor : handleSaveBulkVisitors}
            variant="contained"
            color="primary"
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : editingVisitor ? 'Update Visitor' : `Save Visitors`}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default ApprovedVisitors
