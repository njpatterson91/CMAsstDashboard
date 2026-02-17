import React, { useState, useEffect, useContext } from 'react'
import {
  Box,
  Typography,
  Paper,
  Autocomplete,
  TextField,
  Grid,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
} from '@mui/material'
import {
  CheckCircle as ApproveIcon,
  Cancel as RejectIcon,
  Add as AddIcon,
  Edit as EditIcon,
} from '@mui/icons-material'
import { apiClient } from '../services/api'
import { AuthContext } from '../context/AuthContext'

interface Youth {
  id: number
  first_name: string
  last_name: string
  jsw: { id: number; first_name: string; last_name: string } | null
  case_manager: { id: number; first_name: string; last_name: string } | null
  therapist: { id: number; first_name: string; last_name: string } | null
}

interface Visitor {
  id: number
  first_name: string
  last_name: string
  relation_to_youth: string
  phone: string | null
  notes: string | null
  status: string
  youth_id: number
  approval_date: string | null
  approved_by_id: number | null
}

const PendingApproval: React.FC = () => {
  const authContext = useContext(AuthContext)
  const [youthList, setYouthList] = useState<Youth[]>([])
  const [selectedYouth, setSelectedYouth] = useState<Youth | null>(null)
  const [pendingVisitors, setPendingVisitors] = useState<Visitor[]>([])
  const [openAddDialog, setOpenAddDialog] = useState(false)
  const [editingVisitor, setEditingVisitor] = useState<Visitor | null>(null)
  const [newVisitor, setNewVisitor] = useState({
    first_name: '',
    last_name: '',
    relation_to_youth: '',
    phone: '',
    notes: '',
  })

  useEffect(() => {
    fetchYouthList()
    fetchPendingVisitors() // Fetch all pending visitors on mount
  }, [])

  useEffect(() => {
    if (selectedYouth) {
      fetchPendingVisitors(selectedYouth.id)
    } else {
      fetchPendingVisitors() // Fetch all when youth is deselected
    }
  }, [selectedYouth])

  const fetchYouthList = async () => {
    try {
      const response = await apiClient.get('/approved-visitors/youth-with-staff/list')
      setYouthList(response.data)
    } catch (error) {
      console.error('Error fetching youth list:', error)
    }
  }

  const fetchPendingVisitors = async (youthId?: number) => {
    try {
      const params: any = { status: 'pending' }
      if (youthId) {
        params.youth_id = youthId
      }
      const response = await apiClient.get('/approved-visitors/', { params })
      setPendingVisitors(response.data)
    } catch (error) {
      console.error('Error fetching pending visitors:', error)
    }
  }

  const handleAddVisitor = async () => {
    if (!selectedYouth) return
    try {
      await apiClient.post('/approved-visitors/', {
        ...newVisitor,
        youth_id: selectedYouth.id,
        status: 'pending',
        is_active: false,
      })
      setNewVisitor({
        first_name: '',
        last_name: '',
        relation_to_youth: '',
        phone: '',
        notes: '',
      })
      setOpenAddDialog(false)
      fetchPendingVisitors(selectedYouth?.id)
    } catch (error) {
      console.error('Error adding visitor:', error)
    }
  }

  const handleEditVisitor = (visitor: Visitor) => {
    setEditingVisitor(visitor)
    setNewVisitor({
      first_name: visitor.first_name,
      last_name: visitor.last_name,
      relation_to_youth: visitor.relation_to_youth,
      phone: visitor.phone || '',
      notes: visitor.notes || '',
    })
    setOpenAddDialog(true)
  }

  const handleUpdateVisitor = async () => {
    if (!editingVisitor) return
    try {
      await apiClient.put(`/approved-visitors/${editingVisitor.id}`, {
        ...newVisitor,
        youth_id: editingVisitor.youth_id,
      })
      setNewVisitor({
        first_name: '',
        last_name: '',
        relation_to_youth: '',
        phone: '',
        notes: '',
      })
      setEditingVisitor(null)
      setOpenAddDialog(false)
      fetchPendingVisitors(selectedYouth?.id)
    } catch (error) {
      console.error('Error updating visitor:', error)
    }
  }

  const handleCloseDialog = () => {
    setOpenAddDialog(false)
    setEditingVisitor(null)
    setNewVisitor({
      first_name: '',
      last_name: '',
      relation_to_youth: '',
      phone: '',
      notes: '',
    })
  }

  const handleApprove = async (visitorId: number) => {
    // For PoC, use staff ID 1 as default approver
    const approverId = authContext?.user?.id || 1
    try {
      await apiClient.post(`/approved-visitors/${visitorId}/approve`, null, {
        params: {
          approved_by_id: approverId,
        },
      })
      fetchPendingVisitors(selectedYouth?.id)
    } catch (error) {
      console.error('Error approving visitor:', error)
    }
  }

  const handleReject = async (visitorId: number) => {
    // For PoC, use staff ID 1 as default rejector
    const rejecterId = authContext?.user?.id || 1
    try {
      await apiClient.post(`/approved-visitors/${visitorId}/reject`, null, {
        params: {
          rejected_by_id: rejecterId,
        },
      })
      fetchPendingVisitors(selectedYouth?.id)
    } catch (error) {
      console.error('Error rejecting visitor:', error)
    }
  }

  const getYouthName = (youthId: number): string => {
    const youth = youthList.find((y) => y.id === youthId)
    return youth ? `${youth.last_name}, ${youth.first_name}` : 'Unknown'
  }

  return (
    <Box>
      <Typography variant="h4" component="h1" sx={{ mb: 4, fontWeight: 600 }}>
        Pending Visitor Approval
      </Typography>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Autocomplete
              options={youthList}
              getOptionLabel={(youth) => `${youth.last_name}, ${youth.first_name}`}
              value={selectedYouth}
              onChange={(_, newValue) => setSelectedYouth(newValue)}
              renderInput={(params) => (
                <TextField {...params} label="Select Youth" variant="outlined" />
              )}
              isOptionEqualToValue={(option, value) => option.id === value.id}
            />
          </Grid>

          {selectedYouth && (
            <>
              <Grid item xs={12} md={6}>
                <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
                  <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => setOpenAddDialog(true)}
                  >
                    Add Visitor
                  </Button>
                </Box>
              </Grid>

              <Grid item xs={12}>
                <Typography variant="h6" sx={{ mb: 2 }}>
                  Youth Information
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={4}>
                    <Typography variant="subtitle2" color="text.secondary">
                      JSW
                    </Typography>
                    <Typography variant="body1">
                      {selectedYouth.jsw
                        ? `${selectedYouth.jsw.first_name} ${selectedYouth.jsw.last_name}`
                        : 'Not assigned'}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Case Manager
                    </Typography>
                    <Typography variant="body1">
                      {selectedYouth.case_manager
                        ? `${selectedYouth.case_manager.first_name} ${selectedYouth.case_manager.last_name}`
                        : 'Not assigned'}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Therapist
                    </Typography>
                    <Typography variant="body1">
                      {selectedYouth.therapist
                        ? `${selectedYouth.therapist.first_name} ${selectedYouth.therapist.last_name}`
                        : 'Not assigned'}
                    </Typography>
                  </Grid>
                </Grid>
              </Grid>
            </>
          )}
        </Grid>
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Pending Visitors {selectedYouth && `for ${selectedYouth.first_name} ${selectedYouth.last_name}`}
        </Typography>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Youth</TableCell>
                <TableCell>Visitor Name</TableCell>
                <TableCell>Relation</TableCell>
                <TableCell>Phone</TableCell>
                <TableCell>Notes</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pendingVisitors.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    No pending visitors
                  </TableCell>
                </TableRow>
              ) : (
                pendingVisitors.map((visitor) => (
                  <TableRow key={visitor.id}>
                    <TableCell>{getYouthName(visitor.youth_id)}</TableCell>
                    <TableCell>
                      {visitor.first_name} {visitor.last_name}
                    </TableCell>
                    <TableCell>{visitor.relation_to_youth}</TableCell>
                    <TableCell>{visitor.phone || 'N/A'}</TableCell>
                    <TableCell>{visitor.notes || 'N/A'}</TableCell>
                    <TableCell>
                      <Chip label={visitor.status} color="warning" size="small" />
                    </TableCell>
                    <TableCell align="right">
                      <IconButton
                        color="primary"
                        onClick={() => handleEditVisitor(visitor)}
                        title="Edit"
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton
                        color="success"
                        onClick={() => handleApprove(visitor.id)}
                        title="Approve"
                      >
                        <ApproveIcon />
                      </IconButton>
                      <IconButton
                        color="error"
                        onClick={() => handleReject(visitor.id)}
                        title="Reject"
                      >
                        <RejectIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Add/Edit Visitor Dialog */}
      <Dialog open={openAddDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{editingVisitor ? 'Edit Visitor' : 'Add Pending Visitor'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                label="First Name"
                value={newVisitor.first_name}
                onChange={(e) => setNewVisitor({ ...newVisitor, first_name: e.target.value })}
                fullWidth
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Last Name"
                value={newVisitor.last_name}
                onChange={(e) => setNewVisitor({ ...newVisitor, last_name: e.target.value })}
                fullWidth
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Relation to Youth"
                value={newVisitor.relation_to_youth}
                onChange={(e) => setNewVisitor({ ...newVisitor, relation_to_youth: e.target.value })}
                fullWidth
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Phone"
                value={newVisitor.phone}
                onChange={(e) => setNewVisitor({ ...newVisitor, phone: e.target.value })}
                fullWidth
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Notes"
                value={newVisitor.notes}
                onChange={(e) => setNewVisitor({ ...newVisitor, notes: e.target.value })}
                multiline
                rows={3}
                fullWidth
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            onClick={editingVisitor ? handleUpdateVisitor : handleAddVisitor}
            variant="contained"
            disabled={
              !newVisitor.first_name || !newVisitor.last_name || !newVisitor.relation_to_youth
            }
          >
            {editingVisitor ? 'Update Visitor' : 'Add Visitor'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default PendingApproval
