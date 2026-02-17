import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  FormLabel,
  Select,
  MenuItem,
  Grid,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material'
import { apiClient } from '../services/api'
import { getErrorMessage } from '../utils/errorHandler'

interface Writeup {
  id: number
  youth_id: number
  youth_name?: string
  offense_category_id: number
  offense_category_name?: string
  incident_date: string
  incident_description: string
  status: string
  date_created: string
}

interface Youth {
  id: number
  first_name: string
  last_name: string
}

const WriteupQueue: React.FC = () => {
  const theme = useTheme()
  const [writeups, setWriteups] = useState<Writeup[]>([])
  const [youths, setYouths] = useState<Youth[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [queueType, setQueueType] = useState<'draft' | 'board_review'>('draft')
  const [editingWriteup, setEditingWriteup] = useState<Writeup | null>(null)
  const [openEditDialog, setOpenEditDialog] = useState(false)
  const [formData, setFormData] = useState({
    status: '',
    incident_description: '',
  })

  useEffect(() => {
    fetchData()
  }, [queueType])

  const fetchData = async () => {
    setLoading(true)
    try {
      const status = queueType === 'draft' ? 'Draft' : 'Pending_Board_Review'
      const [writeupRes, youthRes] = await Promise.all([
        apiClient.get('/writeups/', { params: { status } }),
        apiClient.get('/youth/'),
      ])

      const youthMap = new Map(youthRes.data.map((y: Youth) => [y.id, `${y.first_name} ${y.last_name}`]))

      const enrichedWriteups = writeupRes.data.map((w: any) => ({
        ...w,
        youth_name: youthMap.get(w.youth_id) || 'Unknown',
      }))

      setWriteups(enrichedWriteups)
      setYouths(youthRes.data)
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load writeup queue'))
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (writeup: Writeup) => {
    setEditingWriteup(writeup)
    setFormData({
      status: writeup.status,
      incident_description: writeup.incident_description,
    })
    setOpenEditDialog(true)
  }

  const handleCloseEditDialog = () => {
    setOpenEditDialog(false)
    setEditingWriteup(null)
    setFormData({ status: '', incident_description: '' })
  }

  const handleSave = async () => {
    if (!editingWriteup) return

    try {
      await apiClient.put(`/writeups/${editingWriteup.id}`, {
        status: formData.status,
        incident_description: formData.incident_description,
      })
      setSuccess(`Writeup updated successfully`)
      await fetchData()
      handleCloseEditDialog()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update writeup'))
    }
  }

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this writeup?')) return

    try {
      await apiClient.delete(`/writeups/${id}`)
      setSuccess('Writeup deleted successfully')
      await fetchData()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete writeup'))
    }
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'> = {
      Draft: 'default',
      Submitted: 'info',
      Pending_Board_Review: 'warning',
      Closed: 'success',
    }
    return colors[status] || 'default'
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
          Writeup Queue
        </Typography>
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={fetchData}>
          Refresh
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      {/* Queue Type Toggle */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm="auto">
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
                Queue Type:
              </Typography>
            </Grid>
            <Grid item xs={12} sm="auto">
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant={queueType === 'draft' ? 'contained' : 'outlined'}
                  onClick={() => setQueueType('draft')}
                >
                  Drafts
                </Button>
                <Button
                  variant={queueType === 'board_review' ? 'contained' : 'outlined'}
                  onClick={() => setQueueType('board_review')}
                >
                  Waiting on Board Review
                </Button>
              </Box>
            </Grid>
            <Grid item xs={12} sm="auto" sx={{ ml: 'auto' }}>
              <Typography variant="body2" color="textSecondary">
                {writeups.length} {queueType === 'draft' ? 'draft' : 'board review'} writeup{writeups.length !== 1 ? 's' : ''}
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Writeups Table */}
      <Card>
        <CardContent sx={{ p: 0 }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead
                  sx={{
                    backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[100],
                  }}
                >
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Youth</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Incident Date</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Description</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 600 }} align="right">
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {writeups.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                        <Typography color="textSecondary">No writeups in this queue</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    writeups.map((writeup) => (
                      <TableRow key={writeup.id} hover>
                        <TableCell>{writeup.youth_name}</TableCell>
                        <TableCell>{new Date(writeup.incident_date).toLocaleDateString()}</TableCell>
                        <TableCell sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {writeup.incident_description}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={writeup.status === 'Pending_Board_Review' ? 'Pending Board Review' : writeup.status}
                            color={getStatusColor(writeup.status)}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell align="right">
                          <IconButton
                            size="small"
                            onClick={() => handleEdit(writeup)}
                            color="primary"
                            title="Edit"
                          >
                            <EditIcon />
                          </IconButton>
                          <IconButton
                            size="small"
                            onClick={() => handleDelete(writeup.id)}
                            color="error"
                            title="Delete"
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
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={openEditDialog} onClose={handleCloseEditDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Edit Writeup
          <IconButton onClick={handleCloseEditDialog} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {editingWriteup && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
              <Typography variant="body2" color="textSecondary">
                Youth: <strong>{editingWriteup.youth_name}</strong>
              </Typography>

              <TextField
                fullWidth
                multiline
                rows={4}
                label="Incident Description"
                value={formData.incident_description}
                onChange={(e) =>
                  setFormData({ ...formData, incident_description: e.target.value })
                }
              />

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
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCloseEditDialog}>Cancel</Button>
          <Button onClick={handleSave} variant="contained">
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default WriteupQueue
