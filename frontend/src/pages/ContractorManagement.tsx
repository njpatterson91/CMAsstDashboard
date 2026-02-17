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

interface Contractor {
  id: number
  first_name: string
  last_name: string
  company?: string
  position?: string
  phone?: string
  email?: string
}

const ContractorManagement = () => {
  const theme = useTheme()
  const [contractors, setContractors] = useState<Contractor[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    company: '',
    position: '',
    phone: '',
    email: '',
  })
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)

  // Fetch contractors
  const fetchContractors = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await apiClient.listContractors()
      setContractors(response.data)
    } catch (error: any) {
      setError(getErrorMessage(error, 'Failed to fetch contractors'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchContractors()
  }, [])

  // Handlers
  const handleAddClick = () => {
    setEditingId(null)
    setFormData({
      first_name: '',
      last_name: '',
      company: '',
      position: '',
      phone: '',
      email: '',
    })
    setDialogOpen(true)
  }

  const handleEditClick = (contractor: Contractor) => {
    setEditingId(contractor.id)
    setFormData({
      first_name: contractor.first_name,
      last_name: contractor.last_name,
      company: contractor.company || '',
      position: contractor.position || '',
      phone: contractor.phone || '',
      email: contractor.email || '',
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
        await apiClient.updateContractor(editingId, formData)
      } else {
        await apiClient.createContractor(formData)
      }
      setDialogOpen(false)
      fetchContractors()
    } catch (error: any) {
      setError(getErrorMessage(error, 'Failed to save contractor'))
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
      await apiClient.deleteContractor(deleteConfirmId)
      setDeleteConfirmOpen(false)
      fetchContractors()
    } catch (error: any) {
      setError(getErrorMessage(error, 'Failed to delete contractor'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ mb: 3 }}>
          Contractor Management
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6">Contractors</Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={handleAddClick}
            disabled={loading}
          >
            Add Contractor
          </Button>
        </Box>

        {loading && !dialogOpen && <CircularProgress sx={{ display: 'block', mx: 'auto' }} />}

        {!loading && contractors.length === 0 ? (
          <Typography color="textSecondary" sx={{ py: 4, textAlign: 'center' }}>
            No contractors yet. Click "Add Contractor" to create one.
          </Typography>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[100] }}>
                  <TableCell sx={{ fontWeight: 'bold' }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Company</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Position</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Phone</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Email</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', width: 100 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {contractors.map((contractor) => (
                  <TableRow key={contractor.id} hover>
                    <TableCell>
                      {contractor.first_name} {contractor.last_name}
                    </TableCell>
                    <TableCell>{contractor.company || '-'}</TableCell>
                    <TableCell>{contractor.position || '-'}</TableCell>
                    <TableCell>{contractor.phone || '-'}</TableCell>
                    <TableCell>{contractor.email || '-'}</TableCell>
                    <TableCell>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => handleEditClick(contractor)}
                        disabled={loading}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDelete(contractor.id)}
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

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingId ? 'Edit Contractor' : 'Add Contractor'}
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
            label="Company"
            value={formData.company}
            onChange={(e) => setFormData({ ...formData, company: e.target.value })}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Position"
            value={formData.position}
            onChange={(e) => setFormData({ ...formData, position: e.target.value })}
            margin="normal"
            placeholder="e.g., Counselor, Instructor"
          />
          <TextField
            fullWidth
            label="Phone"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            margin="normal"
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
            Are you sure you want to delete this contractor?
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

export default ContractorManagement
