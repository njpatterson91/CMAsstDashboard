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
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import AddIcon from '@mui/icons-material/Add'
import { apiClient } from '../services/api'
import { getErrorMessage } from '../utils/errorHandler'

interface SIR {
  id: number
  youth_id: number
  title: string
  description?: string
  severity?: string
  status: string
}

interface Youth {
  id: number
  first_name: string
  last_name: string
}

const SIRs = () => {
  const theme = useTheme()
  const [sirs, setSIRs] = useState<SIR[]>([])
  const [youth, setYouth] = useState<Youth[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    youth_id: '',
    title: '',
    description: '',
    severity: 'Medium',
    status: 'Open',
  })
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)

  const fetchSIRs = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await apiClient.listSIRs()
      setSIRs(response.data)
    } catch (error: any) {
      setError(getErrorMessage(error, 'Failed to fetch SIRs'))
    } finally {
      setLoading(false)
    }
  }

  const fetchYouth = async () => {
    try {
      const response = await apiClient.listYouth()
      setYouth(response.data)
    } catch (error: any) {
      console.error('Failed to fetch youth')
    }
  }

  useEffect(() => {
    fetchSIRs()
    fetchYouth()
  }, [])

  const handleAddClick = () => {
    setEditingId(null)
    setFormData({
      youth_id: '',
      title: '',
      description: '',
      severity: 'Medium',
      status: 'Open',
    })
    setDialogOpen(true)
  }

  const handleEditClick = (sir: SIR) => {
    setEditingId(sir.id)
    setFormData({
      youth_id: sir.youth_id.toString(),
      title: sir.title,
      description: sir.description || '',
      severity: sir.severity || 'Medium',
      status: sir.status,
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.youth_id || !formData.title) {
      setError('Youth and title are required')
      return
    }
    setLoading(true)
    try {
      const data = {
        youth_id: parseInt(formData.youth_id),
        title: formData.title,
        description: formData.description || null,
        severity: formData.severity,
        status: formData.status,
      }
      if (editingId) {
        await apiClient.updateSIR(editingId, data)
      } else {
        await apiClient.createSIR(data)
      }
      setDialogOpen(false)
      fetchSIRs()
    } catch (error: any) {
      setError(getErrorMessage(error, 'Failed to save SIR'))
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
      await apiClient.deleteSIR(deleteConfirmId)
      setDeleteConfirmOpen(false)
      fetchSIRs()
    } catch (error: any) {
      setError(getErrorMessage(error, 'Failed to delete SIR'))
    } finally {
      setLoading(false)
    }
  }

  const getYouthName = (youthId: number) => {
    const youthRecord = youth.find((y) => y.id === youthId)
    return youthRecord ? `${youthRecord.first_name} ${youthRecord.last_name}` : `Youth #${youthId}`
  }

  const getSeverityColor = (severity?: string) => {
    switch (severity) {
      case 'Low':
        return 'success'
      case 'Medium':
        return 'warning'
      case 'High':
        return 'error'
      default:
        return 'default'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Open':
        return 'error'
      case 'In Progress':
        return 'warning'
      case 'Closed':
        return 'success'
      default:
        return 'default'
    }
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ mb: 3 }}>
          Significant Incident Reports (SIRs)
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6">Incident Reports</Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={handleAddClick}
            disabled={loading}
          >
            Create SIR
          </Button>
        </Box>

        {loading && !dialogOpen && <CircularProgress sx={{ display: 'block', mx: 'auto' }} />}

        {!loading && sirs.length === 0 ? (
          <Typography color="textSecondary" sx={{ py: 4, textAlign: 'center' }}>
            No incident reports yet.
          </Typography>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[100] }}>
                  <TableCell sx={{ fontWeight: 'bold' }}>Youth</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Title</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Severity</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', width: 100 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {sirs.map((sir) => (
                  <TableRow key={sir.id} hover>
                    <TableCell>{getYouthName(sir.youth_id)}</TableCell>
                    <TableCell>{sir.title}</TableCell>
                    <TableCell>
                      <Chip
                        label={sir.severity || 'N/A'}
                        color={getSeverityColor(sir.severity)}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={sir.status}
                        color={getStatusColor(sir.status)}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => handleEditClick(sir)}
                        disabled={loading}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDelete(sir.id)}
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

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingId ? 'Edit SIR' : 'Create SIR'}
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <FormControl fullWidth margin="normal">
            <InputLabel>Youth</InputLabel>
            <Select
              value={formData.youth_id}
              label="Youth"
              onChange={(e) => setFormData({ ...formData, youth_id: e.target.value })}
              required
            >
              {youth.map((y) => (
                <MenuItem key={y.id} value={y.id}>
                  {y.first_name} {y.last_name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            fullWidth
            label="Title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label="Description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            margin="normal"
            multiline
            rows={3}
          />
          <FormControl fullWidth margin="normal">
            <InputLabel>Severity</InputLabel>
            <Select
              value={formData.severity}
              label="Severity"
              onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
            >
              <MenuItem value="Low">Low</MenuItem>
              <MenuItem value="Medium">Medium</MenuItem>
              <MenuItem value="High">High</MenuItem>
            </Select>
          </FormControl>
          <FormControl fullWidth margin="normal">
            <InputLabel>Status</InputLabel>
            <Select
              value={formData.status}
              label="Status"
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <MenuItem value="Open">Open</MenuItem>
              <MenuItem value="In Progress">In Progress</MenuItem>
              <MenuItem value="Closed">Closed</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSave}
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : editingId ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete this SIR?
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

export default SIRs
