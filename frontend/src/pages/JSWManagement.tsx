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

interface JSW {
  id: number
  first_name: string
  last_name: string
  phone?: string
}

const JSWManagement = () => {
  const theme = useTheme()
  
  // JSW state
  const [jsw, setJSW] = useState<JSW[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
  })
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)

  // Fetch JSW members
  const fetchJSW = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await apiClient.listJSW()
      setJSW(response.data)
    } catch (error: any) {
      setError(getErrorMessage(error, 'Failed to fetch JSW'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchJSW()
  }, [])

  const handleAddClick = () => {
    setEditingId(null)
    setFormData({
      first_name: '',
      last_name: '',
      phone: '',
    })
    setDialogOpen(true)
  }

  const handleEditClick = (jswMember: JSW) => {
    setEditingId(jswMember.id)
    setFormData({
      first_name: jswMember.first_name,
      last_name: jswMember.last_name,
      phone: jswMember.phone || '',
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.first_name || !formData.last_name) {
      setError('First name and last name are required')
      return
    }
    setLoading(true)
    try {
      if (editingId) {
        await apiClient.updateJSW(editingId, formData)
      } else {
        await apiClient.createJSW(formData)
      }
      setDialogOpen(false)
      fetchJSW()
    } catch (error: any) {
      setError(getErrorMessage(error, 'Failed to save JSW'))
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
      await apiClient.deleteJSW(deleteConfirmId)
      fetchJSW()
      setDeleteConfirmOpen(false)
    } catch (error: any) {
      setError(getErrorMessage(error, 'Failed to delete JSW'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ mb: 3 }}>
          Juvenile Services Workers (JSW)
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6">JSW Members</Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={handleAddClick}
            disabled={loading}
          >
            Add JSW
          </Button>
        </Box>

        {loading && <CircularProgress sx={{ display: 'block', mx: 'auto' }} />}

        {!loading && jsw.length === 0 ? (
          <Typography color="textSecondary" sx={{ py: 4, textAlign: 'center' }}>
            No JSW members yet. Click "Add JSW" to create one.
          </Typography>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[100] }}>
                  <TableCell sx={{ fontWeight: 'bold' }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Phone</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', width: 100 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {jsw.map((member) => (
                  <TableRow key={member.id} hover>
                    <TableCell>
                      {member.first_name} {member.last_name}
                    </TableCell>
                    <TableCell>{member.phone || '-'}</TableCell>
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

      {/* JSW Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingId ? 'Edit JSW' : 'Add JSW'}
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
            label="Phone"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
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
            Are you sure you want to delete this JSW?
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

export default JSWManagement
