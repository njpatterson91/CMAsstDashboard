import { useState, useEffect } from 'react'
import { useTheme } from '@mui/material/styles'
import {
  Box,
  Container,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Table,
  TableContainer,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Paper,
  IconButton,
  Alert,
  CircularProgress,
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import AddIcon from '@mui/icons-material/Add'
import { apiClient } from '../services/api'
import { getErrorMessage } from '../utils/errorHandler'

interface Staff {
  id: number
  first_name: string
  last_name: string
  position: string
  phone?: number
  email?: string
}

const StaffManagement = () => {
  const theme = useTheme()
  
  // Staff state
  const [staff, setStaff] = useState<Staff[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    position: '',
    phone: '',
    email: '',
    })
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)

  // Fetch staff members
  const fetchStaff = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await apiClient.listStaff()
      setStaff(response.data)
    } catch (error: any) {
      setError(getErrorMessage(error, 'Failed to fetch staff'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStaff()
  }, [])

  // Staff handlers
  const handleAddClick = () => {
    setEditingId(null)
    setFormData({
      first_name: '',
      last_name: '',
      position: '',
      phone: '',
      email: '',
    })
    setDialogOpen(true)
  }

  const handleEditClick = (staffMember: Staff) => {
    setEditingId(staffMember.id)
    setFormData({
      first_name: staffMember.first_name,
      last_name: staffMember.last_name,
      position: staffMember.position,
      phone: staffMember.phone || '',
      email: staffMember.email || '',
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.first_name || !formData.last_name || !formData.position) {
      setError('First name, last name, and position are required')
      return
    }
    setLoading(true)
    try {
      if (editingId) {
        await apiClient.updateStaff(editingId, formData)
      } else {
        await apiClient.createStaff(formData)
      }
      setDialogOpen(false)
      fetchStaff()
    } catch (error: any) {
      setError(getErrorMessage(error, 'Failed to save staff'))
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = (id: number) => {
    setDeleteConfirmId(id)
    setDeleteConfirmOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deleteConfirmId) return
    setLoading(true)
    try {
      await apiClient.deleteStaff(deleteConfirmId)
      fetchStaff()
      setDeleteConfirmOpen(false)
    } catch (error: any) {
      setError(getErrorMessage(error, 'Failed to delete staff'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ mb: 3 }}>
          Staff Management
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6">Staff Members</Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={handleAddClick}
            disabled={loading}
          >
            Add Staff
          </Button>
        </Box>

        {loading && <CircularProgress sx={{ display: 'block', mx: 'auto' }} />}

        {!loading && staff.length === 0 ? (
          <Typography color="textSecondary" sx={{ py: 4, textAlign: 'center' }}>
            No staff members yet. Click "Add Staff" to create one.
          </Typography>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[100] }}>
                  <TableCell sx={{ fontWeight: 'bold' }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Position</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Phone</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Email</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', width: 100 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {staff.map((member) => (
                  <TableRow key={member.id} hover>
                    <TableCell>
                      {member.first_name} {member.last_name}
                    </TableCell>
                    <TableCell>{member.position}</TableCell>
                    <TableCell>{member.phone || '-'}</TableCell>
                    <TableCell>{member.email || '-'}</TableCell>
                    <TableCell>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => handleEditClick(member)}
                        disabled={loading}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDelete(member.id)}
                        disabled={loading}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Box>

      {/* Staff Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingId ? 'Edit Staff Member' : 'Add Staff Member'}
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <TextField
            fullWidth
            label="First Name"
            value={formData.first_name}
            onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label="Last Name"
            value={formData.last_name}
            onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label="Position"
            value={formData.position}
            onChange={(e) => setFormData({ ...formData, position: e.target.value })}
            margin="normal"
            required
            placeholder="e.g., Case Manager, Therapist"
          />
          <TextField
            fullWidth
            label="Extension (4-digit)"
            type="number"
            value={formData.phone}
            onChange={(e) => {
              const val = e.target.value
              setFormData({ ...formData, phone: val })
            }}
            margin="normal"
            placeholder="e.g., 1234"
            inputProps={{ maxLength: 4, min: 0, max: 9999 }}
          />
          <TextField
            fullWidth
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSave}
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete this staff member?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)}>Cancel</Button>
          <Button
            onClick={handleConfirmDelete}
            color="error"
            variant="contained"
            disabled={loading}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}

export default StaffManagement

