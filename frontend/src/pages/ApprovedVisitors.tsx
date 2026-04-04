import React, { useState } from 'react'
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
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  Phone as PhoneIcon,
  SortByAlpha as SortByAlphaIcon,
} from '@mui/icons-material'
import { useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../services/api'
import { useYouth } from '../hooks/queries/useYouth'
import { useApprovedVisitors as useApprovedVisitorQuery } from '../hooks/queries/useVisitations'
import type { Youth, ApprovedVisitor } from '../types'
import { getErrorMessage } from '../utils/errorHandler'
import { useConfirmDialog } from '../hooks/useConfirmDialog'

const ApprovedVisitors: React.FC = () => {
  const { confirm, ConfirmDialogComponent } = useConfirmDialog()
  const theme = useTheme()
  const queryClient = useQueryClient()

  // React Query hooks
  const { data: youths = [], isLoading: loadingYouth } = useYouth()
  const { data: visitors = [], isLoading: loadingVisitors } = useApprovedVisitorQuery()
  const loading = loadingYouth || loadingVisitors

  // UI State
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [openDialog, setOpenDialog] = useState(false)
  const [editingVisitor, setEditingVisitor] = useState<ApprovedVisitor | null>(null)
  const [filterYouth, setFilterYouth] = useState<Youth | null>(null)

  // View / Sort State
  const [selectedYouth, setSelectedYouth] = useState<Youth | null>(null)
  const [sortAlpha, setSortAlpha] = useState<'asc' | 'desc'>('asc')
  const [showActiveOnly, setShowActiveOnly] = useState(false)
  const [securityFilter, setSecurityFilter] = useState<'all' | 'Staff Secure' | 'Hardware Secure'>('all')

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
    existingId?: number // real DB id if this is an existing visitor
    first_name: string
    last_name: string
    relation_to_youth: string
    phone: string
    notes: string
    is_active: boolean
    _dirty?: boolean // track if existing row was modified
  }>>([
    { id: '1', first_name: '', last_name: '', relation_to_youth: '', phone: '', notes: '', is_active: true }
  ])

  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  // Get visitors for a specific youth
  const getVisitorsForYouth = (youthId: number): ApprovedVisitor[] => {
    let list = visitors.filter(v => v.youth_id === youthId)
    if (showActiveOnly) {
      list = list.filter(v => v.is_active)
    }
    list.sort((a, b) => {
      const cmp = a.last_name.localeCompare(b.last_name) || a.first_name.localeCompare(b.first_name)
      return sortAlpha === 'asc' ? cmp : -cmp
    })
    return list
  }

  // Get youth grouped by security level, sorted alphabetically
  const getGroupedYouth = (): { label: string; youth: Youth[] }[] => {
    // Only active youth (status 0)
    let activeYouth = youths.filter(y => y.status === 0)

    // Apply security filter
    if (securityFilter !== 'all') {
      activeYouth = activeYouth.filter(y => y.security_level === securityFilter)
    }

    // Sort alphabetically by last name, then first name
    activeYouth.sort((a, b) => {
      const cmp = a.last_name.localeCompare(b.last_name) || a.first_name.localeCompare(b.first_name)
      return sortAlpha === 'asc' ? cmp : -cmp
    })

    const groups: Record<string, Youth[]> = {
      'Staff Secure': [],
      'Hardware Secure': [],
      'Other': [],
    }
    for (const y of activeYouth) {
      const level = y.security_level || 'Other'
      if (!groups[level]) groups[level] = []
      groups[level].push(y)
    }
    const order = ['Staff Secure', 'Hardware Secure', 'Other']
    return order
      .filter(label => groups[label] && groups[label].length > 0)
      .map(label => ({ label, youth: groups[label] }))
  }

  // Handler to open the manage dialog for a specific youth from the list
  const handleEditYouthVisitors = (youth: Youth) => {
    setFilterYouth(youth)
    setSelectedYouth(youth)
    // We need to wait for filterYouth to be set, then open dialog
    // Since handleOpenDialog uses filterYouth, set it and open immediately
    // Build the bulk visitor rows directly
    setError(null)
    setSuccess(null)
    setEditingVisitor(null)
    setFormErrors({})
    setFormData({
      youth_id: youth.id,
      first_name: '',
      last_name: '',
      relation_to_youth: '',
      phone: '',
      notes: '',
      is_active: true,
    })
    // Pre-populate with existing visitors for this youth
    const existingRows = visitors
      .filter(v => v.youth_id === youth.id)
      .map((v) => ({
        id: `existing-${v.id}`,
        existingId: v.id,
        first_name: v.first_name,
        last_name: v.last_name,
        relation_to_youth: v.relation_to_youth,
        phone: v.phone || '',
        notes: v.notes || '',
        is_active: v.is_active,
        _dirty: false,
      }))
    const newRow = {
      id: 'new-1',
      first_name: '',
      last_name: '',
      relation_to_youth: '',
      phone: '',
      notes: '',
      is_active: true,
    }
    setBulkVisitors([...existingRows, newRow])
    setOpenDialog(true)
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
      { id: '1', first_name: '', last_name: '', relation_to_youth: '', phone: '', notes: '', is_active: true }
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
      setEditingVisitor(null)
      setFormErrors({})
      setFormData({
        youth_id: filterYouth?.id || 0,
        first_name: '',
        last_name: '',
        relation_to_youth: '',
        phone: '',
        notes: '',
        is_active: true,
      })
      // Pre-populate with existing visitors for this youth
      const existingRows = visitors
        .filter(v => filterYouth && v.youth_id === filterYouth.id)
        .map((v, idx) => ({
          id: `existing-${v.id}`,
          existingId: v.id,
          first_name: v.first_name,
          last_name: v.last_name,
          relation_to_youth: v.relation_to_youth,
          phone: v.phone || '',
          notes: v.notes || '',
          is_active: v.is_active,
          _dirty: false,
        }))
      // Always add one empty row at the bottom for new entries
      const newRow = {
        id: `new-1`,
        first_name: '',
        last_name: '',
        relation_to_youth: '',
        phone: '',
        notes: '',
        is_active: true,
      }
      setBulkVisitors([...existingRows, newRow])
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

    setError(null)
    try {
      await apiClient.put(`/approved-visitors/${editingVisitor!.id}`, formData)
      setSuccess('Approved visitor updated successfully')
      queryClient.invalidateQueries({ queryKey: ['approved-visitors'] })
      handleCloseDialog()
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to save visitor'))
    }
  }

  const handleAddRow = () => {
    const newIds = bulkVisitors
      .filter(v => v.id.startsWith('new-'))
      .map(v => parseInt(v.id.replace('new-', '')))
    const nextId = newIds.length > 0 ? Math.max(...newIds) + 1 : 1
    setBulkVisitors([...bulkVisitors, { 
      id: `new-${nextId}`, 
      first_name: '', 
      last_name: '', 
      relation_to_youth: '', 
      phone: '', 
      notes: '',
      is_active: true,
    }])
  }

  const handleRemoveRow = (id: string) => {
    // Don't allow removing the last new row
    const newRows = bulkVisitors.filter(v => !v.existingId)
    if (!id.startsWith('existing-') && newRows.length <= 1) {
      setError('At least one empty row is required for adding new visitors')
      setTimeout(() => setError(null), 3000)
      return
    }
    setBulkVisitors(bulkVisitors.filter(v => v.id !== id))
  }

  const handleBulkVisitorChange = (id: string, field: string, value: string | boolean) => {
    setBulkVisitors(bulkVisitors.map(v => 
      v.id === id ? { ...v, [field]: value, _dirty: v.existingId ? true : undefined } : v
    ))
  }

  const handleSaveBulkVisitors = async () => {
    if (!filterYouth) {
      setError('Please select a youth first')
      return
    }

    // Separate existing (dirty) visitors from new visitors
    const dirtyExisting = bulkVisitors.filter(v => v.existingId && v._dirty)
    const newVisitors = bulkVisitors.filter(v => 
      !v.existingId && v.first_name.trim() && v.last_name.trim() && v.relation_to_youth.trim()
    )
    // Check for removed existing visitors (ones that were in the original list but removed from dialog)
    const existingIdsInDialog = bulkVisitors.filter(v => v.existingId).map(v => v.existingId!)
    const removedVisitors = visitors
      .filter(v => filterYouth && v.youth_id === filterYouth.id)
      .filter(v => !existingIdsInDialog.includes(v.id))

    // Validate dirty existing visitors have required fields
    for (const v of dirtyExisting) {
      if (!v.first_name.trim() || !v.last_name.trim() || !v.relation_to_youth.trim()) {
        setError('All existing visitors must have first name, last name, and relation filled in')
        return
      }
    }

    if (dirtyExisting.length === 0 && newVisitors.length === 0 && removedVisitors.length === 0) {
      setError('No changes to save. Modify existing visitors, add new ones, or remove visitors.')
      return
    }

    setError(null)
    try {
      const promises: Promise<unknown>[] = []

      // Update modified existing visitors
      for (const visitor of dirtyExisting) {
        promises.push(
          apiClient.put(`/approved-visitors/${visitor.existingId}`, {
            youth_id: filterYouth.id,
            first_name: visitor.first_name,
            last_name: visitor.last_name,
            relation_to_youth: visitor.relation_to_youth,
            phone: visitor.phone || null,
            notes: visitor.notes || null,
            is_active: visitor.is_active,
          })
        )
      }

      // Create new visitors
      for (const visitor of newVisitors) {
        promises.push(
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
      }

      // Delete removed visitors
      for (const visitor of removedVisitors) {
        promises.push(
          apiClient.delete(`/approved-visitors/${visitor.id}`)
        )
      }
      
      await Promise.all(promises)
      const parts: string[] = []
      if (dirtyExisting.length > 0) parts.push(`${dirtyExisting.length} updated`)
      if (newVisitors.length > 0) parts.push(`${newVisitors.length} added`)
      if (removedVisitors.length > 0) parts.push(`${removedVisitors.length} removed`)
      setSuccess(`Visitors saved: ${parts.join(', ')}`)
      queryClient.invalidateQueries({ queryKey: ['approved-visitors'] })
      handleCloseDialog()
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to save visitors'))
    }
  }

  const handleDeleteVisitor = async (id: number) => {
    const ok = await confirm({ title: 'Remove Visitor', message: 'Are you sure you want to remove this approved visitor?' })
    if (!ok) return

    try {
      await apiClient.delete(`/approved-visitors/${id}`)
      setSuccess('Approved visitor removed successfully')
      queryClient.invalidateQueries({ queryKey: ['approved-visitors'] })
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to delete visitor'))
    }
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

      {/* Filter & Sort Controls */}
      <Card sx={{ mb: 3, p: 2 }}>
        <Grid container spacing={2} alignItems="center">
          {/* Security level filter */}
          <Grid item xs={6} sm={4} md={3}>
            <FormControl fullWidth size="small">
              <Select
                value={securityFilter}
                onChange={(e) => setSecurityFilter(e.target.value as 'all' | 'Staff Secure' | 'Hardware Secure')}
                displayEmpty
              >
                <MenuItem value="all">All Security Levels</MenuItem>
                <MenuItem value="Staff Secure">Staff Secure</MenuItem>
                <MenuItem value="Hardware Secure">Hardware Secure</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          {/* Active visitors filter */}
          <Grid item xs={6} sm={4} md={3}>
            <FormControl fullWidth size="small">
              <Select
                value={showActiveOnly ? 'active' : 'all'}
                onChange={(e) => setShowActiveOnly(e.target.value === 'active')}
              >
                <MenuItem value="all">All Visitor Statuses</MenuItem>
                <MenuItem value="active">Active Visitors Only</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          {/* Alpha sort toggle */}
          <Grid item xs={6} sm={4} md={2}>
            <Button
              variant="outlined"
              size="small"
              fullWidth
              startIcon={<SortByAlphaIcon />}
              onClick={() => setSortAlpha(prev => prev === 'asc' ? 'desc' : 'asc')}
              title={sortAlpha === 'asc' ? 'A → Z' : 'Z → A'}
              sx={{ minWidth: 0, whiteSpace: 'nowrap', height: 40 }}
            >
              {sortAlpha === 'asc' ? 'A → Z' : 'Z → A'}
            </Button>
          </Grid>
        </Grid>
      </Card>

      {/* Youth List grouped by Security Level */}
      {(() => {
        const groups = getGroupedYouth()
        if (groups.length === 0) {
          return (
            <Card sx={{ p: 4, textAlign: 'center' }}>
              <Typography color="textSecondary">
                No youth found
              </Typography>
            </Card>
          )
        }
        return groups.map((group) => (
          <Card key={group.label} sx={{ mb: 3 }}>
            <Box sx={{
              px: 2, py: 1.5,
              backgroundColor: group.label === 'Hardware Secure'
                ? (theme.palette.mode === 'dark' ? 'rgba(244,67,54,0.15)' : 'rgba(244,67,54,0.08)')
                : group.label === 'Staff Secure'
                  ? (theme.palette.mode === 'dark' ? 'rgba(33,150,243,0.15)' : 'rgba(33,150,243,0.08)')
                  : undefined,
              borderBottom: `1px solid ${theme.palette.divider}`,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                {group.label}
              </Typography>
              <Chip label={`${group.youth.length} youth`} size="small" variant="outlined" />
            </Box>
            <List disablePadding>
              {group.youth.map((youth, idx) => {
                const youthVisitors = getVisitorsForYouth(youth.id)
                const activeCount = youthVisitors.filter(v => v.is_active).length
                const totalCount = visitors.filter(v => v.youth_id === youth.id).length
                return (
                  <React.Fragment key={youth.id}>
                    {idx > 0 && <Divider />}
                    <ListItem
                      sx={{
                        py: 1.5,
                        px: 2,
                        cursor: 'pointer',
                        '&:hover': {
                          backgroundColor: theme.palette.action.hover,
                        },
                        ...(selectedYouth?.id === youth.id ? {
                          backgroundColor: theme.palette.action.selected,
                        } : {}),
                      }}
                      onClick={() => {
                        setSelectedYouth(selectedYouth?.id === youth.id ? null : youth)
                      }}
                    >
                      <ListItemText
                        primary={
                          <Typography sx={{ fontWeight: 500 }}>
                            {youth.last_name}, {youth.first_name}
                          </Typography>
                        }
                        secondary={
                          totalCount > 0
                            ? `${activeCount} active visitor${activeCount !== 1 ? 's' : ''}${totalCount !== activeCount ? ` (${totalCount} total)` : ''}`
                            : 'No visitors'
                        }
                      />
                      <ListItemSecondaryAction>
                        <IconButton
                          edge="end"
                          color="primary"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleEditYouthVisitors(youth)
                          }}
                          title="Manage visitors"
                          aria-label="Manage visitors"
                          size="small"
                        >
                          <EditIcon />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>

                    {/* Expanded visitor detail when youth is selected */}
                    {selectedYouth?.id === youth.id && (
                      <Box sx={{ px: 2, pb: 2, backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)' }}>
                        {youthVisitors.length === 0 ? (
                          <Typography variant="body2" color="textSecondary" sx={{ py: 1, pl: 2 }}>
                            No approved visitors — click the pencil to add some
                          </Typography>
                        ) : (
                          <TableContainer>
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell sx={{ fontWeight: 600 }}>Visitor Name</TableCell>
                                  <TableCell sx={{ fontWeight: 600 }}>Relation</TableCell>
                                  <TableCell sx={{ fontWeight: 600 }}>Phone</TableCell>
                                  <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {youthVisitors.map((visitor) => (
                                  <TableRow key={visitor.id}>
                                    <TableCell>{visitor.first_name} {visitor.last_name}</TableCell>
                                    <TableCell>{visitor.relation_to_youth}</TableCell>
                                    <TableCell>
                                      {visitor.phone ? (
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                          <PhoneIcon fontSize="small" color="action" />
                                          {visitor.phone}
                                        </Box>
                                      ) : (
                                        <Typography variant="body2" color="textSecondary">N/A</Typography>
                                      )}
                                    </TableCell>
                                    <TableCell>
                                      <Chip
                                        label={visitor.is_active ? 'Active' : 'Inactive'}
                                        size="small"
                                        color={visitor.is_active ? 'success' : 'default'}
                                      />
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        )}
                      </Box>
                    )}
                  </React.Fragment>
                )
              })}
            </List>
          </Card>
        ))
      })()}

      {/* Create/Edit Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth={editingVisitor ? "md" : "lg"} fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="h6" component="span">
              {editingVisitor ? 'Edit Approved Visitor' : 'Manage Approved Visitors'}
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
                Edit existing visitors and add new ones, then click Save All Changes
              </Typography>
            )}
          </Box>
          <IconButton onClick={handleCloseDialog} size="small" aria-label="Close dialog">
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
              {/* Existing Visitors Section */}
              {bulkVisitors.some(v => v.existingId) && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600, color: 'text.secondary' }}>
                    Existing Approved Visitors
                  </Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 600, minWidth: 120 }}>First Name *</TableCell>
                          <TableCell sx={{ fontWeight: 600, minWidth: 120 }}>Last Name *</TableCell>
                          <TableCell sx={{ fontWeight: 600, minWidth: 150 }}>Relation *</TableCell>
                          <TableCell sx={{ fontWeight: 600, minWidth: 120 }}>Phone</TableCell>
                          <TableCell sx={{ fontWeight: 600, minWidth: 150 }}>Notes</TableCell>
                          <TableCell sx={{ fontWeight: 600, minWidth: 90 }}>Status</TableCell>
                          <TableCell sx={{ fontWeight: 600, width: 60 }}>Remove</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {bulkVisitors.filter(v => v.existingId).map((visitor) => (
                          <TableRow 
                            key={visitor.id}
                            sx={{
                              backgroundColor: visitor._dirty 
                                ? (theme.palette.mode === 'dark' ? 'rgba(255,167,38,0.08)' : 'rgba(255,167,38,0.06)')
                                : undefined,
                            }}
                          >
                            <TableCell>
                              <TextField
                                size="small"
                                fullWidth
                                value={visitor.first_name}
                                onChange={(e) => handleBulkVisitorChange(visitor.id, 'first_name', e.target.value)}
                              />
                            </TableCell>
                            <TableCell>
                              <TextField
                                size="small"
                                fullWidth
                                value={visitor.last_name}
                                onChange={(e) => handleBulkVisitorChange(visitor.id, 'last_name', e.target.value)}
                              />
                            </TableCell>
                            <TableCell>
                              <TextField
                                size="small"
                                fullWidth
                                value={visitor.relation_to_youth}
                                onChange={(e) => handleBulkVisitorChange(visitor.id, 'relation_to_youth', e.target.value)}
                              />
                            </TableCell>
                            <TableCell>
                              <TextField
                                size="small"
                                fullWidth
                                value={visitor.phone}
                                onChange={(e) => handleBulkVisitorChange(visitor.id, 'phone', e.target.value)}
                              />
                            </TableCell>
                            <TableCell>
                              <TextField
                                size="small"
                                fullWidth
                                value={visitor.notes}
                                onChange={(e) => handleBulkVisitorChange(visitor.id, 'notes', e.target.value)}
                              />
                            </TableCell>
                            <TableCell>
                              <Select
                                size="small"
                                value={visitor.is_active ? 'active' : 'inactive'}
                                onChange={(e) => handleBulkVisitorChange(visitor.id, 'is_active', e.target.value === 'active')}
                                sx={{ minWidth: 90 }}
                              >
                                <MenuItem value="active">Active</MenuItem>
                                <MenuItem value="inactive">Inactive</MenuItem>
                              </Select>
                            </TableCell>
                            <TableCell>
                              <IconButton
                                size="small"
                                onClick={() => handleRemoveRow(visitor.id)}
                                color="error"
                                title="Remove visitor"
                                aria-label="Remove visitor"
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  {bulkVisitors.some(v => v.existingId && v._dirty) && (
                    <Typography variant="caption" color="warning.main" sx={{ mt: 0.5, display: 'block' }}>
                      Highlighted rows have unsaved changes
                    </Typography>
                  )}
                </Box>
              )}

              {/* New Visitors Section */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                  Add New Visitors
                </Typography>
                <Button
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={handleAddRow}
                >
                  Add Row
                </Button>
              </Box>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                Fill in visitor details below. Leave rows empty to skip them.
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, minWidth: 120 }}>First Name *</TableCell>
                      <TableCell sx={{ fontWeight: 600, minWidth: 120 }}>Last Name *</TableCell>
                      <TableCell sx={{ fontWeight: 600, minWidth: 150 }}>Relation *</TableCell>
                      <TableCell sx={{ fontWeight: 600, minWidth: 120 }}>Phone</TableCell>
                      <TableCell sx={{ fontWeight: 600, minWidth: 150 }}>Notes</TableCell>
                      <TableCell sx={{ fontWeight: 600, width: 60 }}>Remove</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {bulkVisitors.filter(v => !v.existingId).map((visitor) => (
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
                            aria-label="Remove row"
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
            {loading ? <CircularProgress size={20} /> : editingVisitor ? 'Update Visitor' : 'Save All Changes'}
          </Button>
        </DialogActions>
      </Dialog>
      {ConfirmDialogComponent}
    </Box>
  )
}

export default ApprovedVisitors
