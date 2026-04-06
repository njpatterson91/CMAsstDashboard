import React, { useState, useEffect, useMemo } from 'react'
import {
  Box,
  Typography,
  Card,
  Button,
  Alert,
  CircularProgress,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Select,
  MenuItem,
  FormControl,
  FormLabel,
  TextField,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Collapse,
  Tooltip,
  Autocomplete,
} from '@mui/material'
import {
  CloudUpload as UploadIcon,
  Check as CheckIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  Close as CloseIcon,
  Archive as ArchiveIcon,
  Unarchive as UnarchiveIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  PictureAsPdf as PdfIcon,
} from '@mui/icons-material'
import { apiClient, API_BASE_URL } from '../services/api'
import { downloadBlob } from '../utils/downloadBlob'
import { getErrorMessage } from '../utils/errorHandler'
import { WRITEUP_STATUSES } from '../utils/constants'
import { formatDateAbsolute } from '../utils/dateUtils'

interface ProcessingFile {
  filename: string
  page_count: number
  original_file?: string
}

interface PendingWriteup {
  id: number
  youth_id: number | null
  youth_name: string
  offense_category_name: string
  incident_date: string | null
  incident_time: string | null
  incident_location: string | null
  status: string
  current_pdf: string | null
}

interface BoardOutcome {
  id: number
  outcome_type: string
  description?: string
}

const DboardUpload: React.FC = () => {
  const [processingFiles, setProcessingFiles] = useState<ProcessingFile[]>([])
  const [pendingWriteups, setPendingWriteups] = useState<PendingWriteup[]>([])
  const [boardOutcomes, setBoardOutcomes] = useState<BoardOutcome[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [matching, setMatching] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const [mergeStartDate, setMergeStartDate] = useState('')
  const [mergeEndDate, setMergeEndDate] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modalError, setModalError] = useState('')

  // Deferred writeups state
  const [deferredWriteups, setDeferredWriteups] = useState<PendingWriteup[]>([])
  const [showModalDeferred, setShowModalDeferred] = useState(false)

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedPdfFile, setSelectedPdfFile] = useState('')

  // Match form state
  const [selectedWriteupId, setSelectedWriteupId] = useState<number | string>('')
  const [selectedOutcomeId, setSelectedOutcomeId] = useState<number | string>('')
  const [selectedStatus, setSelectedStatus] = useState('Submitted')
  const [boardNotes, setBoardNotes] = useState('')
  const [youthFilter, setYouthFilter] = useState<string | null>(null)

  // Derived: unique youth names from pending writeups
  const uniqueYouthNames = useMemo(
    () => [...new Set(pendingWriteups.map((w) => w.youth_name))].sort(),
    [pendingWriteups]
  )

  // Derived: filtered pending writeups by selected youth
  const filteredPendingWriteups = useMemo(
    () => youthFilter ? pendingWriteups.filter((w) => w.youth_name === youthFilter) : pendingWriteups,
    [pendingWriteups, youthFilter]
  )

  const writeupStatuses = WRITEUP_STATUSES

  useEffect(() => {
    loadAll()
  }, [])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [pendingRes, outcomesRes, deferredRes] = await Promise.all([
        apiClient.get<PendingWriteup[]>('/writeups/pending-dboard'),
        apiClient.get<BoardOutcome[]>('/writeups/board-outcomes/'),
        apiClient.get<PendingWriteup[]>('/writeups/deferred-dboard'),
      ])
      setPendingWriteups(pendingRes.data)
      setBoardOutcomes(outcomesRes.data)
      setDeferredWriteups(deferredRes.data)
      await fetchProcessingFiles()
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load data'))
    } finally {
      setLoading(false)
    }
  }

  const fetchProcessingFiles = async () => {
    try {
      const res = await apiClient.get<{ files: ProcessingFile[] }>('/writeups/processing-files')
      setProcessingFiles(res.data.files)
    } catch (err) {
      console.error('Failed to fetch processing files:', err)
    }
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) return

    setUploading(true)
    setError('')
    setSuccess('')

    try {
      const formData = new FormData()
      Array.from(files).forEach((file) => {
        formData.append('files', file)
      })

      const response = await apiClient.post('/writeups/upload-completed-pdfs', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      const result = response.data as {
        chunks: ProcessingFile[]
        message: string
        skipped?: { filename: string; reason: string }[]
      }

      let msg = result.message
      if (result.skipped && result.skipped.length > 0) {
        msg += ` | Skipped ${result.skipped.length}: ` + result.skipped.map((s) => `${s.filename} (${s.reason})`).join(', ')
      }
      setSuccess(msg)
      setTimeout(() => setSuccess(''), 8000)

      await fetchProcessingFiles()
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to upload PDFs'))
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  const handleDeleteProcessingFile = async (filename: string) => {
    try {
      await apiClient.delete(`/writeups/processing-files/${encodeURIComponent(filename)}`)
      setProcessingFiles((prev) => prev.filter((f) => f.filename !== filename))
      if (selectedPdfFile === filename) {
        handleCloseModal()
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete file'))
    }
  }

  const handleOpenModal = (filename: string) => {
    setSelectedPdfFile(filename)
    setSelectedWriteupId('')
    setSelectedOutcomeId('')
    setSelectedStatus('Submitted')
    setBoardNotes('')
    setModalError('')
    setYouthFilter(null)
    setModalOpen(true)
  }

  const handleCloseModal = () => {
    setModalOpen(false)
    setSelectedPdfFile('')
    setSelectedWriteupId('')
    setSelectedOutcomeId('')
    setSelectedStatus('Submitted')
    setBoardNotes('')
    setModalError('')
    setYouthFilter(null)
  }

  const handleConfirmMatch = async () => {
    if (!selectedWriteupId || !selectedPdfFile) {
      setModalError('Please select a pending writeup')
      return
    }

    setMatching(true)
    setModalError('')

    try {
      await apiClient.post(`/writeups/match-completed-pdf/${selectedWriteupId}`, {
        temp_filename: selectedPdfFile,
        board_outcome_id: selectedOutcomeId || null,
        board_notes: boardNotes || null,
        status: selectedStatus,
      })

      handleCloseModal()
      setSuccess('PDF matched successfully')
      setTimeout(() => setSuccess(''), 5000)

      // Refresh both lists
      const [pendingRes, deferredRes] = await Promise.all([
        apiClient.get<PendingWriteup[]>('/writeups/pending-dboard'),
        apiClient.get<PendingWriteup[]>('/writeups/deferred-dboard'),
        fetchProcessingFiles(),
      ])
      setPendingWriteups(pendingRes.data)
      setDeferredWriteups(deferredRes.data)
    } catch (err) {
      setModalError(getErrorMessage(err, 'Failed to match PDF'))
    } finally {
      setMatching(false)
    }
  }

  const handleDeferWriteup = async (writeupId: number) => {
    try {
      await apiClient.post(`/writeups/${writeupId}/defer-dboard`)
      setPendingWriteups((prev) => prev.filter((w) => w.id !== writeupId))
      if (selectedWriteupId === writeupId) setSelectedWriteupId('')
      const res = await apiClient.get<PendingWriteup[]>('/writeups/deferred-dboard')
      setDeferredWriteups(res.data)
    } catch (err) {
      setModalError(getErrorMessage(err, 'Failed to defer writeup'))
    }
  }

  const handleRestoreWriteup = async (writeupId: number) => {
    try {
      await apiClient.post(`/writeups/${writeupId}/restore-dboard`)
      setDeferredWriteups((prev) => prev.filter((w) => w.id !== writeupId))
      const res = await apiClient.get<PendingWriteup[]>('/writeups/pending-dboard')
      setPendingWriteups(res.data)
    } catch (err) {
      setModalError(getErrorMessage(err, 'Failed to restore writeup'))
    }
  }

  const handleArchiveProcessingFile = async (filename: string) => {
    try {
      await apiClient.post(`/writeups/processing-files/${encodeURIComponent(filename)}/archive`)
      setProcessingFiles((prev) => prev.filter((f) => f.filename !== filename))
      handleCloseModal()
      setSuccess('PDF archived — you can find it in archived_pdfs')
      setTimeout(() => setSuccess(''), 5000)
    } catch (err) {
      setModalError(getErrorMessage(err, 'Failed to archive PDF'))
    }
  }

  const handleDownloadCombinedPdf = async () => {
    if (pendingWriteups.length === 0) {
      setError('No pending board review writeups to combine')
      return
    }
    setDownloadingPdf(true)
    setError('')
    try {
      const params: Record<string, string> = {}
      if (mergeStartDate) params.start_date = mergeStartDate
      if (mergeEndDate) params.end_date = mergeEndDate
      const response = await apiClient.get('/writeups/pending-board-review/merge-pdfs', {
        responseType: 'blob',
        params,
      })
      const timestamp = new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '_')
      downloadBlob(response.data as BlobPart, `pending_board_review_combined_${timestamp}.pdf`)
      setSuccess('Combined PDF downloaded')
      setTimeout(() => setSuccess(''), 5000)
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to download combined PDF'))
    } finally {
      setDownloadingPdf(false)
    }
  }

  const token = localStorage.getItem('auth_token') || ''

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
            Dboard Upload
          </Typography>
          <Chip label={`Pending: ${pendingWriteups.length}`} color="warning" variant="filled" size="medium" sx={{ fontWeight: 600 }} />
          <Chip label={`Processing: ${processingFiles.length}`} color="info" variant="filled" size="medium" sx={{ fontWeight: 600 }} />
          {deferredWriteups.length > 0 && (
            <Chip label={`Deferred: ${deferredWriteups.length}`} color="default" variant="filled" size="medium" sx={{ fontWeight: 600 }} />
          )}
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="contained"
            component="label"
            startIcon={uploading ? <CircularProgress size={20} color="inherit" /> : <UploadIcon />}
            disabled={uploading}
          >
            {uploading ? 'Splitting...' : 'Upload & Split PDF'}
            <input type="file" hidden multiple accept="application/pdf" onChange={handleFileUpload} />
          </Button>
          <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>
            PDF files only
          </Typography>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadAll} disabled={loading}>
            Refresh
          </Button>
          {pendingWriteups.length > 0 && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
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
              <Button
                variant="outlined"
                color="secondary"
                startIcon={downloadingPdf ? <CircularProgress size={20} color="inherit" /> : <PdfIcon />}
                onClick={handleDownloadCombinedPdf}
                disabled={downloadingPdf}
              >
                {downloadingPdf ? 'Combining...' : 'Combine All PDFs'}
              </Button>
            </Box>
          )}
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>
      )}

      {/* Processing Files Table */}
      <Card sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
          Processing Files ({processingFiles.length})
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Click a file to open it and match it to a pending writeup.
        </Typography>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress />
          </Box>
        ) : processingFiles.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
            No files in processing — upload a completed PDF above to get started
          </Typography>
        ) : (
          <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 600 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Filename</TableCell>
                  <TableCell align="center">Pages</TableCell>
                  <TableCell align="center" sx={{ width: 50 }}></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {processingFiles.map((file) => (
                  <TableRow
                    key={file.filename}
                    hover
                    onClick={() => handleOpenModal(file.filename)}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 400 }}>
                        {file.filename}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={`${file.page_count}p`} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell align="center">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={(e) => { e.stopPropagation(); handleDeleteProcessingFile(file.filename) }}
                        aria-label="Delete file"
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
      </Card>

      {/* Full-Screen Match Modal */}
      <Dialog open={modalOpen} onClose={handleCloseModal} maxWidth="xl" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Match Processing PDF
          <Button onClick={handleCloseModal} size="small">
            <CloseIcon />
          </Button>
        </DialogTitle>

        <DialogContent dividers sx={{ maxHeight: '80vh', overflowY: 'auto', p: 0 }}>
          <Grid container sx={{ minHeight: '70vh' }}>
            {/* Left Side: Form + Pending/Deferred lists */}
            <Grid item xs={12} md={4} sx={{ p: 3, overflowY: 'auto', maxHeight: '80vh', borderRight: { md: 1 }, borderColor: { md: 'divider' } }}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Match Details
                </Typography>

                {modalError && (
                  <Alert severity="error" onClose={() => setModalError('')}>{modalError}</Alert>
                )}

                <Autocomplete
                  options={uniqueYouthNames}
                  value={youthFilter}
                  onChange={(_e, value) => { setYouthFilter(value); setSelectedWriteupId('') }}
                  renderInput={(params) => (
                    <TextField {...params} label="Filter by Youth" placeholder="Type to search..." size="small" />
                  )}
                  size="small"
                  fullWidth
                />

                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Pending Writeup *</FormLabel>
                  <Select
                    value={selectedWriteupId}
                    onChange={(e) => setSelectedWriteupId(e.target.value)}
                    displayEmpty
                    size="small"
                  >
                    <MenuItem value="">
                      <em>{youthFilter ? `Select writeup for ${youthFilter}...` : 'Select a pending writeup...'}</em>
                    </MenuItem>
                    {filteredPendingWriteups.map((w) => (
                      <MenuItem key={w.id} value={w.id}>
                        {w.youth_name} — {formatDateAbsolute(w.incident_date)}{w.incident_time ? ` ${w.incident_time}` : ''} — {w.offense_category_name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Board Outcome</FormLabel>
                  <Select
                    value={selectedOutcomeId}
                    onChange={(e) => setSelectedOutcomeId(e.target.value)}
                    displayEmpty
                    size="small"
                  >
                    <MenuItem value="">
                      <em>Select outcome...</em>
                    </MenuItem>
                    {boardOutcomes.map((o) => (
                      <MenuItem key={o.id} value={o.id}>
                        {o.outcome_type}{o.description ? ` — ${o.description}` : ''}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Writeup Status</FormLabel>
                  <Select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value as string)}
                    size="small"
                  >
                    {writeupStatuses.map((s) => (
                      <MenuItem key={s} value={s}>
                        {s.replace(/_/g, ' ')}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Box>
                  <FormLabel sx={{ mb: 1, fontWeight: 500, display: 'block' }}>Board Notes</FormLabel>
                  <TextField
                    placeholder="Optional notes..."
                    value={boardNotes}
                    onChange={(e) => setBoardNotes(e.target.value)}
                    multiline
                    rows={3}
                    fullWidth
                    size="small"
                  />
                </Box>

                {/* Pending Writeups with Defer buttons */}
                <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                    Pending Writeups ({filteredPendingWriteups.length}{youthFilter ? ` of ${pendingWriteups.length}` : ''})
                  </Typography>
                  {filteredPendingWriteups.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
                      {youthFilter ? `No pending writeups for ${youthFilter}` : 'No pending writeups'}
                    </Typography>
                  ) : (
                    <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 200 }}>
                      <Table size="small" stickyHeader>
                        <TableBody>
                          {filteredPendingWriteups.map((w) => (
                            <TableRow
                              key={w.id}
                              hover
                              selected={selectedWriteupId === w.id}
                              onClick={() => setSelectedWriteupId(w.id)}
                              sx={{ cursor: 'pointer' }}
                            >
                              <TableCell sx={{ py: 0.5 }}>
                                <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.8rem' }}>
                                  {w.youth_name}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {formatDateAbsolute(w.incident_date)}{w.incident_time ? ` ${w.incident_time}` : ''} — {w.offense_category_name}
                                </Typography>
                              </TableCell>
                              <TableCell align="right" sx={{ py: 0.5, width: 40 }}>
                                <Tooltip title="Defer — missing PDF">
                                  <IconButton
                                    size="small"
                                    onClick={(e) => { e.stopPropagation(); handleDeferWriteup(w.id) }}
                                    aria-label="Defer writeup"
                                  >
                                    <ArchiveIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </Box>

                {/* Deferred Writeups — collapsible */}
                {deferredWriteups.length > 0 && (
                  <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 1 }}>
                    <Box
                      sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: 0.5 }}
                      onClick={() => setShowModalDeferred(!showModalDeferred)}
                    >
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        Deferred ({deferredWriteups.length})
                      </Typography>
                      {showModalDeferred ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                    </Box>
                    <Collapse in={showModalDeferred}>
                      <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 180, mt: 1 }}>
                        <Table size="small" stickyHeader>
                          <TableBody>
                            {deferredWriteups.map((w) => (
                              <TableRow key={w.id} hover>
                                <TableCell sx={{ py: 0.5 }}>
                                  <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.8rem' }}>
                                    {w.youth_name}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    {formatDateAbsolute(w.incident_date)}{w.incident_time ? ` ${w.incident_time}` : ''} — {w.offense_category_name}
                                  </Typography>
                                </TableCell>
                                <TableCell align="right" sx={{ py: 0.5, width: 40 }}>
                                  <Tooltip title="Restore to pending">
                                    <IconButton
                                      size="small"
                                      color="primary"
                                      onClick={() => handleRestoreWriteup(w.id)}
                                      aria-label="Restore writeup"
                                    >
                                      <UnarchiveIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Collapse>
                  </Box>
                )}
              </Box>
            </Grid>

            {/* Right Side: PDF Preview */}
            <Grid item xs={12} md={8} sx={{ display: 'flex', flexDirection: 'column', height: '80vh' }}>
              <Box sx={{ px: 2, py: 1, borderBottom: 1, borderColor: 'divider', bgcolor: 'action.hover' }}>
                <Typography variant="subtitle2" color="text.secondary">
                  {selectedPdfFile}
                </Typography>
              </Box>
              <Box sx={{ flex: 1, overflow: 'hidden' }}>
                {selectedPdfFile && (
                  <iframe
                    src={`${API_BASE_URL}/writeups/processing-preview/${encodeURIComponent(selectedPdfFile)}?token=${token}`}
                    style={{ width: '100%', height: '100%', border: 'none' }}
                    title="Processing PDF Preview"
                  />
                )}
              </Box>
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between' }}>
          <Tooltip title="Archive this PDF to come back to it later">
            <Button
              variant="outlined"
              color="warning"
              startIcon={<ArchiveIcon />}
              onClick={() => handleArchiveProcessingFile(selectedPdfFile)}
            >
              Archive PDF
            </Button>
          </Tooltip>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button onClick={handleCloseModal} color="inherit">
              Cancel
            </Button>
            <Button
              variant="contained"
              color="success"
              startIcon={matching ? <CircularProgress size={20} color="inherit" /> : <CheckIcon />}
              onClick={handleConfirmMatch}
              disabled={!selectedWriteupId || matching}
              size="large"
            >
              {matching ? 'Saving...' : `Save & Set ${selectedStatus.replace(/_/g, ' ')}`}
            </Button>
          </Box>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default DboardUpload
