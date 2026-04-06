import React, { useState, useMemo } from 'react'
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
  PictureAsPdf as PdfIcon,
} from '@mui/icons-material'
import { apiClient } from '../services/api'
import { downloadBlob } from '../utils/downloadBlob'
import { getErrorMessage } from '../utils/errorHandler'
import { formatDateAbsolute } from '../utils/dateUtils'
import { getWriteupStatusMapping } from '../utils/chipColors'
import { ConfirmDialog } from '../components/common'
import { useWriteups } from '../hooks/queries/useWriteups'
import { useYouth } from '../hooks/queries/useYouth'
import { useUpdateWriteup, useDeleteWriteup } from '../hooks/mutations/useWriteupMutations'
import type { Writeup, Youth } from '../types'

const WriteupQueue: React.FC = () => {
  const theme = useTheme()
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [queueType, setQueueType] = useState<'draft' | 'board_review'>('draft')
  const [editingWriteup, setEditingWriteup] = useState<Writeup | null>(null)
  const [openEditDialog, setOpenEditDialog] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const [mergeStartDate, setMergeStartDate] = useState('')
  const [mergeEndDate, setMergeEndDate] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null)
  const [formData, setFormData] = useState({
    status: '',
    incident_description: '',
  })

  // React Query hooks
  const status = queueType === 'draft' ? 'Draft' : 'Pending_Board_Review'
  const { data: rawWriteups = [], isLoading: loading, refetch } = useWriteups({ status })
  const { data: youths = [] } = useYouth()
  const updateWriteup = useUpdateWriteup()
  const deleteWriteup = useDeleteWriteup()

  // Enrich writeups with youth names
  const writeups = useMemo(() => {
    const youthMap = new Map(youths.map((y: Youth) => [y.id, `${y.first_name} ${y.last_name}`]))
    return rawWriteups.map(w => ({
      ...w,
      youth_name: youthMap.get(w.youth_id) || 'Unknown',
    }))
  }, [rawWriteups, youths])

  // Filter writeups by date range when dates are set
  const filteredWriteups = useMemo(() => {
    return writeups.filter(w => {
      if (!w.incident_date) return true
      const d = w.incident_date.slice(0, 10)
      if (mergeStartDate && d < mergeStartDate) return false
      if (mergeEndDate && d > mergeEndDate) return false
      return true
    })
  }, [writeups, mergeStartDate, mergeEndDate])

  const handleEdit = (writeup: Writeup) => {
    setEditingWriteup(writeup)
    setFormData({
      status: writeup.status,
      incident_description: writeup.incident_description ?? '',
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
      await updateWriteup.mutateAsync({
        id: editingWriteup.id,
        status: formData.status,
        incident_description: formData.incident_description,
      })
      setSuccess(`Writeup updated successfully`)
      handleCloseEditDialog()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update writeup'))
    }
  }

  const handleDelete = async (id: number) => {
    setDeleteTarget(id)
  }

  const handleConfirmDelete = async () => {
    if (deleteTarget === null) return
    try {
      await deleteWriteup.mutateAsync(deleteTarget)
      setSuccess('Writeup deleted successfully')
      setDeleteTarget(null)
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete writeup'))
      setDeleteTarget(null)
    }
  }

  const handleDownloadMergedPdf = async () => {
    if (writeups.length === 0) {
      setError('No pending board review writeups to combine')
      return
    }

    setDownloadingPdf(true)
    setError('')
    setSuccess('')

    try {
      const response = await apiClient.get('/writeups/pending-board-review/merge-pdfs', {
        responseType: 'blob',
        params: {
          ...(mergeStartDate ? { start_date: mergeStartDate } : {}),
          ...(mergeEndDate ? { end_date: mergeEndDate } : {}),
        },
      })

      const timestamp = new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '_')
      downloadBlob(response.data as BlobPart, `pending_board_review_combined_${timestamp}.pdf`)

      setSuccess('Combined PDF downloaded successfully')
      setTimeout(() => setSuccess(''), 3000)
    } catch (err: unknown) {
      console.error('PDF download error:', err)
      setError(getErrorMessage(err, 'Failed to download combined PDF'))
    } finally {
      setDownloadingPdf(false)
    }
  }

  // Status colors handled by shared util

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
          Writeup Queue
        </Typography>
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={() => refetch()}>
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
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <TextField
                  type="date"
                  size="small"
                  label="Start"
                  value={mergeStartDate}
                  onChange={(e) => setMergeStartDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={{ width: 150 }}
                />
                <TextField
                  type="date"
                  size="small"
                  label="End"
                  value={mergeEndDate}
                  onChange={(e) => setMergeEndDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={{ width: 150 }}
                />
                <Typography variant="body2" color="textSecondary" sx={{ whiteSpace: 'nowrap' }}>
                  {filteredWriteups.length} {queueType === 'draft' ? 'draft' : 'board review'} writeup{filteredWriteups.length !== 1 ? 's' : ''}
                </Typography>
                {queueType === 'board_review' && writeups.length > 0 && (
                  <Button
                    variant="contained"
                    color="primary"
                    size="small"
                    startIcon={downloadingPdf ? <CircularProgress size={16} color="inherit" /> : <PdfIcon />}
                    onClick={handleDownloadMergedPdf}
                    disabled={downloadingPdf}
                  >
                    {downloadingPdf ? 'Combining...' : 'Combine All PDFs'}
                  </Button>
                )}
              </Box>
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
                  {filteredWriteups.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                        <Typography color="textSecondary">No writeups in this queue</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredWriteups.map((writeup) => (
                      <TableRow key={writeup.id} hover>
                        <TableCell>{writeup.youth_name}</TableCell>
                        <TableCell>{formatDateAbsolute(writeup.incident_date)}</TableCell>
                        <TableCell sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {writeup.incident_description}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={writeup.status === 'Pending_Board_Review' ? 'Pending Board Review' : writeup.status}
                            color={getWriteupStatusMapping(writeup.status).color}
                            icon={getWriteupStatusMapping(writeup.status).icon}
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
                            aria-label="Edit writeup"
                          >
                            <EditIcon />
                          </IconButton>
                          <IconButton
                            size="small"
                            onClick={() => handleDelete(writeup.id)}
                            color="error"
                            title="Delete"
                            aria-label="Delete writeup"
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
          <IconButton onClick={handleCloseEditDialog} size="small" aria-label="Close dialog">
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

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Writeup"
        message="Are you sure you want to delete this writeup? This cannot be undone."
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Box>
  )
}

export default WriteupQueue
