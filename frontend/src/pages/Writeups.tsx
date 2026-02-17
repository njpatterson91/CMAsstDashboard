import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  Alert,
  CircularProgress,
  Table,
  TableContainer,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Chip,
  Select,
  MenuItem,
  FormControl,
  FormLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Divider,
  Paper,
  Tabs,
  Tab,
  Input,
  Autocomplete,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  CloudUpload as CloudUploadIcon,
} from '@mui/icons-material'
import { apiClient } from '../services/api'

interface Youth {
  id: number
  first_name: string
  last_name: string
}

interface Staff {
  id: number
  first_name: string
  last_name: string
  position: string
}

interface OffenseCategory {
  id: number
  category_name: string
  category_type: string
  points: number
  description?: string
}

interface ResidentResponse {
  id: number
  response_type: string
  description?: string
}

interface DisciplinaryBoardOutcome {
  id: number
  outcome_type: string
  description?: string
}

interface Writeup {
  id: number
  youth_id: number
  offense_category_id: number
  incident_date: string
  incident_time?: string
  incident_location: string
  incident_description?: string
  youth_statement?: string
  issuing_staff_id?: number
  issuing_staff_name?: string
  resident_response_id?: number
  board_outcome_id?: number
  board_hearing_conducted: boolean
  board_hearing_date?: string
  status: string
  date_created: string
  pdf_filename?: string
}

interface WriteupDetail extends Writeup {
  offense_category?: OffenseCategory
  issuing_staff?: Staff
  resident_response?: ResidentResponse
  board_outcome?: DisciplinaryBoardOutcome
}

const Writeups: React.FC = () => {
  const theme = useTheme()
  
  // Data loading
  const [youths, setYouths] = useState<Youth[]>([])
  const [staff, setStaff] = useState<Staff[]>([])
  const [offenseCategories, setOffenseCategories] = useState<OffenseCategory[]>([])
  const [residentResponses, setResidentResponses] = useState<ResidentResponse[]>([])
  const [boardOutcomes, setBoardOutcomes] = useState<DisciplinaryBoardOutcome[]>([])
  const [writeups, setWriteups] = useState<Writeup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // UI State
  const [openDialog, setOpenDialog] = useState(false)
  const [editingWriteup, setEditingWriteup] = useState<WriteupDetail | null>(null)
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [filterCategoryType, setFilterCategoryType] = useState<string>('')
  const [activeTab, setActiveTab] = useState<number>(0)

  // PDF Upload State
  const [selectedPDFFile, setSelectedPDFFile] = useState<File | null>(null)
  const [pdfFileName, setPDFFileName] = useState<string | null>(null)
  const [pdfValidating, setPDFValidating] = useState(false)
  const [pdfPageCount, setPDFPageCount] = useState<number | null>(null)
  const [pdfSplitting, setPDFSplitting] = useState(false)

  // Form State
  const [formData, setFormData] = useState({
    youth_id: 0,
    offense_category_id: 0,
    incident_date: new Date().toISOString().split('T')[0],
    incident_time: '09:00',
    incident_location: '',
    incident_description: '',
    youth_statement: '',
    issuing_staff_id: 0,
    issuing_staff_name: '',
    resident_response_id: 0,
    board_hearing_conducted: false,
    board_hearing_date: '',
    board_notes: '',
    status: 'Draft',
    board_outcome_id: 0,
  })

  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  // Load all data on mount
  useEffect(() => {
    loadAllData()
  }, [])

  const loadAllData = async () => {
    setLoading(true)
    try {
      const [youthRes, staffRes, categoriesRes, responsesRes, outcomesRes, writeupRes] = await Promise.all([
        apiClient.get('/youth/'),
        apiClient.get('/staff/'),
        apiClient.get('/writeups/offense-categories/'),
        apiClient.get('/writeups/resident-responses/'),
        apiClient.get('/writeups/board-outcomes/'),
        apiClient.get('/writeups/'),
      ])

      setYouths(youthRes.data)
      setStaff(staffRes.data)
      setOffenseCategories(categoriesRes.data)
      setResidentResponses(responsesRes.data)
      setBoardOutcomes(outcomesRes.data)
      setWriteups(writeupRes.data)
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Failed to load data'
      setError(errorMsg)
      console.error('Error loading data:', err)
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      youth_id: 0,
      offense_category_id: 0,
      incident_date: new Date().toISOString().split('T')[0],
      incident_time: '09:00',
      incident_location: '',
      incident_description: '',
      youth_statement: '',
      issuing_staff_id: 0,
      issuing_staff_name: '',
      resident_response_id: 0,
      board_hearing_conducted: false,
      board_hearing_date: '',
      board_notes: '',
      status: 'Draft',
      board_outcome_id: 0,
    })
    setFormErrors({})
  }

  const validateForm = () => {
    const errors: Record<string, string> = {}

    if (!formData.youth_id) errors.youth_id = 'Youth is required'
    if (!formData.offense_category_id) errors.offense_category_id = 'Offense category is required'
    if (!formData.incident_date) errors.incident_date = 'Incident date is required'
    if (!formData.incident_location.trim()) errors.incident_location = 'Location is required'
    if (!formData.incident_description.trim()) errors.incident_description = 'Description is required'

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleOpenDialog = (writeup?: WriteupDetail) => {
    if (writeup) {
      setEditingWriteup(writeup)
      setFormData({
        youth_id: writeup.youth_id,
        offense_category_id: writeup.offense_category_id,
        incident_date: writeup.incident_date.split('T')[0],
        incident_time: writeup.incident_time || '09:00',
        incident_location: writeup.incident_location,
        incident_description: writeup.incident_description || '',
        youth_statement: writeup.youth_statement || '',
        issuing_staff_id: writeup.issuing_staff_id || 0,
        issuing_staff_name: writeup.issuing_staff_name || '',
        resident_response_id: writeup.resident_response_id || 0,
        board_hearing_conducted: writeup.board_hearing_conducted,
        board_hearing_date: writeup.board_hearing_date ? writeup.board_hearing_date.split('T')[0] : '',
        board_notes: writeup.board_notes || '',
        status: writeup.status,
        board_outcome_id: writeup.board_outcome_id || 0,
      })
    } else {
      resetForm()
      setEditingWriteup(null)
    }
    setOpenDialog(true)
  }

  const handleCloseDialog = () => {
    setOpenDialog(false)
    setEditingWriteup(null)
    resetForm()
  }

  const handleSaveWriteup = async () => {
    if (!validateForm()) {
      setError('Please fill in all required fields')
      return
    }

    setLoading(true)
    try {
      let submitData: any = {
        youth_id: formData.youth_id,
        offense_category_id: formData.offense_category_id,
        incident_date: `${formData.incident_date}T${formData.incident_time}:00`,
        incident_time: formData.incident_time,  // Send time separately for PDF naming
        incident_location: formData.incident_location,
        incident_description: formData.incident_description,
        youth_statement: formData.youth_statement || null,
        issuing_staff_id: formData.issuing_staff_id || null,
        issuing_staff_name: formData.issuing_staff_name || null,
        status: formData.status,
      }

      // Only include optional fields if they're set
      if (formData.resident_response_id) {
        submitData.resident_response_id = formData.resident_response_id
      }
      if (formData.board_hearing_conducted) {
        submitData.board_hearing_conducted = true
        submitData.board_hearing_date = formData.board_hearing_date ? `${formData.board_hearing_date}T00:00:00` : null
        submitData.board_notes = formData.board_notes || null
        if (formData.board_outcome_id) {
          submitData.board_outcome_id = formData.board_outcome_id
        }
      }

      if (editingWriteup) {
        await apiClient.put(`/writeups/${editingWriteup.id}`, submitData)
        setSuccess('Writeup updated successfully')
      } else {
        await apiClient.post('/writeups/', submitData)
        setSuccess('Writeup created successfully')
      }

      await loadAllData()
      handleCloseDialog()
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Failed to save writeup'
      setError(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteWriteup = async (id: number) => {
    if (!confirm('Are you sure you want to delete this writeup?')) return

    try {
      await apiClient.delete(`/writeups/${id}`)
      setSuccess('Writeup deleted successfully')
      await loadAllData()
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Failed to delete writeup'
      setError(errorMsg)
    }
  }

  const handlePDFSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      if (file.type !== 'application/pdf') {
        setError('Please select a valid PDF file')
        return
      }
      setSelectedPDFFile(file)
      setError(null)
    }
  }

  const handleValidatePDF = async () => {
    if (!selectedPDFFile) {
      setError('Please select a PDF file first')
      return
    }

    setPDFValidating(true)
    setError(null)

    try {
      const response = await apiClient.uploadPDF(selectedPDFFile)
      setPDFFileName(response.data.filename)
      setPDFPageCount(response.data.page_count)
      setSuccess(`PDF uploaded successfully! (${response.data.page_count} pages)`)
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Failed to validate PDF'
      setError(errorMsg)
    } finally {
      setPDFValidating(false)
    }
  }

  const handleSplitPDF = async () => {
    if (!pdfFileName) {
      setError('Please validate a PDF first')
      return
    }

    setPDFSplitting(true)
    setError(null)

    try {
      const response = await apiClient.splitPDF(pdfFileName)
      setSuccess(`Successfully created ${response.data.writeup_count} draft writeup(s)`)
      
      // Reset PDF upload
      setSelectedPDFFile(null)
      setPDFFileName(null)
      setPDFPageCount(null)
      
      // Reload data and switch to writeups tab
      await loadAllData()
      setActiveTab(1)
      
      setTimeout(() => setSuccess(null), 5000)
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Failed to split PDF'
      setError(errorMsg)
    } finally {
      setPDFSplitting(false)
    }
  }

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue)
  }

  // Helper functions
  const getYouthName = (youthId: number) => {
    const youth = youths.find(y => y.id === youthId)
    return youth ? `${youth.first_name} ${youth.last_name}` : 'Unknown'
  }

  const getOffenseName = (categoryId: number) => {
    const category = offenseCategories.find(c => c.id === categoryId)
    return category ? category.category_name : 'Unknown'
  }

  const getOffensePoints = (categoryId: number) => {
    const category = offenseCategories.find(c => c.id === categoryId)
    return category ? category.points : 0
  }

  const filteredWriteups = writeups.filter(w => {
    if (filterStatus !== 'all' && w.status !== filterStatus) return false
    if (filterCategoryType) {
      const category = offenseCategories.find(c => c.id === w.offense_category_id)
      if (category?.category_type !== filterCategoryType) return false
    }
    return true
  })

  if (loading && writeups.length === 0) {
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
          Incident Writeups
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

      {/* Tabs */}
      <Card sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          aria-label="writeups tabs"
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab label="📄 Upload & Process PDF" />
          <Tab label="📋 Writeups" />
        </Tabs>

        {/* Tab 0: PDF Upload */}
        {activeTab === 0 && (
          <Box sx={{ p: 3 }}>
            <Card sx={{ p: 3, backgroundColor: theme.palette.background.default }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Upload Incident Report PDF
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
                Upload a multi-page PDF to automatically create draft writeups. The PDF should have one writeup per 2 pages.
              </Typography>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {/* File Input */}
                <Box sx={{ p: 2, border: '2px dashed', borderColor: 'primary.main', borderRadius: 1, textAlign: 'center', backgroundColor: 'action.hover' }}>
                  <Input
                    type="file"
                    inputProps={{ accept: '.pdf' }}
                    onChange={handlePDFSelected}
                    disabled={pdfValidating}
                    sx={{ mb: 1 }}
                  />
                  {selectedPDFFile && (
                    <Typography variant="body2" sx={{ mt: 1, color: 'success.main' }}>
                      ✓ Selected: {selectedPDFFile.name}
                    </Typography>
                  )}
                </Box>

                {/* Validate Button */}
                {!pdfFileName && (
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<CloudUploadIcon />}
                    onClick={handleValidatePDF}
                    disabled={!selectedPDFFile || pdfValidating}
                    fullWidth
                  >
                    {pdfValidating ? <CircularProgress size={24} /> : 'Validate & Upload PDF'}
                  </Button>
                )}

                {/* Validation Results */}
                {pdfFileName && !pdfSplitting && (
                  <Card sx={{ p: 2, backgroundColor: 'success.light', border: '1px solid', borderColor: 'success.main' }}>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>✓ PDF Validated Successfully</strong>
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                      Pages: {pdfPageCount} | Writeups to Create: {Math.floor((pdfPageCount || 0) / 2)}
                    </Typography>

                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button
                        variant="contained"
                        color="success"
                        onClick={handleSplitPDF}
                        disabled={pdfSplitting}
                      >
                        {pdfSplitting ? (
                          <>
                            <CircularProgress size={20} sx={{ mr: 1 }} />
                            Processing...
                          </>
                        ) : (
                          'Create Writeups'
                        )}
                      </Button>
                      <Button
                        variant="outlined"
                        onClick={() => {
                          setSelectedPDFFile(null)
                          setPDFFileName(null)
                          setPDFPageCount(null)
                        }}
                      >
                        Clear
                      </Button>
                    </Box>
                  </Card>
                )}

                {pdfSplitting && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, backgroundColor: 'info.light', borderRadius: 1 }}>
                    <CircularProgress size={24} />
                    <Typography variant="body2">Processing PDF and creating writeups...</Typography>
                  </Box>
                )}
              </Box>
            </Card>
          </Box>
        )}

        {/* Tab 1: Writeups List */}
        {activeTab === 1 && (
          <Box sx={{ p: 3 }}>
            <Box sx={{ mb: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                variant="contained"
                color="primary"
                startIcon={<AddIcon />}
                onClick={() => handleOpenDialog()}
              >
                New Writeup
              </Button>
            </Box>

            {/* Statistics Cards */}
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h6" color="textSecondary">
                    Total Writeups
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                    {writeups.length}
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h6" color="textSecondary">
                    Minor Offenses
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'info.main' }}>
                    {writeups.filter(w => {
                      const cat = offenseCategories.find(c => c.id === w.offense_category_id)
                      return cat?.category_type === 'Minor Offense'
                    }).length}
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h6" color="textSecondary">
                    Major Offenses
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'warning.main' }}>
                    {writeups.filter(w => {
                      const cat = offenseCategories.find(c => c.id === w.offense_category_id)
                      return cat?.category_type === 'Major Offense'
                    }).length}
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h6" color="textSecondary">
                    SIR Offenses
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'error.main' }}>
                    {writeups.filter(w => {
                      const cat = offenseCategories.find(c => c.id === w.offense_category_id)
                      return cat?.category_type === 'Major Offense SIR'
                    }).length}
                  </Typography>
                </Paper>
              </Grid>
            </Grid>

            {/* Filters */}
            <Card sx={{ mb: 3, p: 2 }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <FormControl sx={{ minWidth: 200 }}>
                  <FormLabel sx={{ mb: 1, fontSize: '0.9rem' }}>Status</FormLabel>
                  <Select
                    size="small"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <MenuItem value="all">All Statuses</MenuItem>
                    <MenuItem value="Draft">Draft</MenuItem>
                    <MenuItem value="Submitted">Submitted</MenuItem>
                    <MenuItem value="Pending_Board_Review">Pending Board Review</MenuItem>
                    <MenuItem value="Closed">Closed</MenuItem>
                  </Select>
                </FormControl>

                <FormControl sx={{ minWidth: 200 }}>
                  <FormLabel sx={{ mb: 1, fontSize: '0.9rem' }}>Offense Type</FormLabel>
                  <Select
                    size="small"
                    value={filterCategoryType}
                    onChange={(e) => setFilterCategoryType(e.target.value)}
                  >
                    <MenuItem value="">All Types</MenuItem>
                    <MenuItem value="Minor Offense">Minor Offense</MenuItem>
                    <MenuItem value="Major Offense">Major Offense</MenuItem>
                    <MenuItem value="Major Offense SIR">Major Offense SIR</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </Card>

            {/* Writeups Table */}
            <Card>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow sx={{ backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[700] : theme.palette.grey[100] }}>
                <TableCell>Youth</TableCell>
                <TableCell>Offense</TableCell>
                <TableCell align="center">Points</TableCell>
                <TableCell>Incident Date</TableCell>
                <TableCell>Location</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredWriteups.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
                    <Typography color="textSecondary">No writeups found</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredWriteups.map((writeup) => (
                  <TableRow key={writeup.id} hover>
                    <TableCell sx={{ fontWeight: 500 }}>
                      {getYouthName(writeup.youth_id)}
                    </TableCell>
                    <TableCell>{getOffenseName(writeup.offense_category_id)}</TableCell>
                    <TableCell align="center">
                      <Chip
                        label={getOffensePoints(writeup.offense_category_id)}
                        size="small"
                        variant="outlined"
                        color={
                          getOffensePoints(writeup.offense_category_id) === 25 ? 'info' :
                          getOffensePoints(writeup.offense_category_id) === 100 && offenseCategories.find(c => c.id === writeup.offense_category_id)?.category_type === 'Major Offense' ? 'warning' :
                          'error'
                        }
                      />
                    </TableCell>
                    <TableCell>
                      {new Date(writeup.incident_date).toLocaleDateString()}
                    </TableCell>
                    <TableCell>{writeup.incident_location}</TableCell>
                    <TableCell>
                      <Chip
                        label={writeup.status}
                        size="small"
                        variant="outlined"
                        color={writeup.status === 'Draft' ? 'default' : writeup.status === 'Closed' ? 'success' : 'primary'}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Button
                        size="small"
                        startIcon={<EditIcon />}
                        onClick={() => handleOpenDialog(writeup as WriteupDetail)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="small"
                        color="error"
                        startIcon={<DeleteIcon />}
                        onClick={() => handleDeleteWriteup(writeup.id)}
                      >
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
            </Box>
        )}
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="xl" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {editingWriteup ? 'Edit Writeup' : 'Create New Writeup'}
          <Button onClick={handleCloseDialog} size="small">
            <CloseIcon />
          </Button>
        </DialogTitle>

        <DialogContent dividers sx={{ maxHeight: '80vh', overflowY: 'auto', p: 0 }}>
          <Grid container sx={{ minHeight: '70vh' }}>
            {/* Left Side: Edit Form */}
            <Grid item xs={12} md={6} sx={{ p: 3, overflowY: 'auto', maxHeight: '80vh', borderRight: { md: 1 }, borderColor: { md: 'divider' } }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            {/* Youth & Offense Section */}
            <Typography variant="h6" sx={{ fontWeight: 600, mt: 1 }}>
              Incident Details
            </Typography>

            <FormControl fullWidth error={!!formErrors.youth_id}>
              <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Youth *</FormLabel>
              <Autocomplete
                options={youths}
                getOptionLabel={(option) => `${option.first_name} ${option.last_name}`}
                value={youths.find((y) => y.id === formData.youth_id) || null}
                onChange={(event, value) => {
                  setFormData({ ...formData, youth_id: value?.id || 0 })
                  setFormErrors({ ...formErrors, youth_id: '' })
                }}
                filterOptions={(options, state) => {
                  // Fuzzy search implementation
                  const inputValue = state.inputValue.toLowerCase()
                  if (!inputValue) return options
                  
                  return options.filter((option) => {
                    const label = `${option.first_name} ${option.last_name}`.toLowerCase()
                    // Check if all characters of input appear in order (fuzzy matching)
                    let inputIndex = 0
                    for (let i = 0; i < label.length && inputIndex < inputValue.length; i++) {
                      if (label[i] === inputValue[inputIndex]) {
                        inputIndex++
                      }
                    }
                    return inputIndex === inputValue.length
                  })
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    placeholder="Search youth by name..."
                    error={!!formErrors.youth_id}
                  />
                )}
                noOptionsText="No matching youth found"
              />
              {formErrors.youth_id && (
                <Typography variant="caption" color="error">{formErrors.youth_id}</Typography>
              )}
            </FormControl>

            <FormControl fullWidth error={!!formErrors.offense_category_id}>
              <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Offense Category *</FormLabel>
              <Autocomplete
                options={offenseCategories}
                getOptionLabel={(option) => `${option.category_name} (${option.points} pts - ${option.category_type})`}
                value={offenseCategories.find((cat) => cat.id === formData.offense_category_id) || null}
                onChange={(event, value) => {
                  setFormData({ ...formData, offense_category_id: value?.id || 0 })
                  setFormErrors({ ...formErrors, offense_category_id: '' })
                }}
                filterOptions={(options, state) => {
                  // Fuzzy search implementation
                  const inputValue = state.inputValue.toLowerCase()
                  if (!inputValue) return options
                  
                  return options.filter((option) => {
                    const label = `${option.category_name} ${option.category_type}`.toLowerCase()
                    // Check if all characters of input appear in order (fuzzy matching)
                    let inputIndex = 0
                    for (let i = 0; i < label.length && inputIndex < inputValue.length; i++) {
                      if (label[i] === inputValue[inputIndex]) {
                        inputIndex++
                      }
                    }
                    return inputIndex === inputValue.length
                  })
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    placeholder="Search offense categories..."
                    error={!!formErrors.offense_category_id}
                  />
                )}
                noOptionsText="No matching offense categories"
              />
              {formErrors.offense_category_id && (
                <Typography variant="caption" color="error">{formErrors.offense_category_id}</Typography>
              )}
            </FormControl>

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Incident Date *"
                  type="date"
                  value={formData.incident_date}
                  onChange={(e) => setFormData({ ...formData, incident_date: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                  error={!!formErrors.incident_date}
                />
                {formErrors.incident_date && (
                  <Typography variant="caption" color="error">{formErrors.incident_date}</Typography>
                )}
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Incident Time"
                  type="time"
                  value={formData.incident_time}
                  onChange={(e) => setFormData({ ...formData, incident_time: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </Grid>

            <TextField
              fullWidth
              label="Incident Location *"
              value={formData.incident_location}
              onChange={(e) => {
                setFormData({ ...formData, incident_location: e.target.value })
                setFormErrors({ ...formErrors, incident_location: '' })
              }}
              error={!!formErrors.incident_location}
              helperText={formErrors.incident_location}
            />

            <TextField
              fullWidth
              label="Incident Description *"
              multiline
              rows={3}
              value={formData.incident_description}
              onChange={(e) => {
                setFormData({ ...formData, incident_description: e.target.value })
                setFormErrors({ ...formErrors, incident_description: '' })
              }}
              error={!!formErrors.incident_description}
              helperText={formErrors.incident_description}
            />

            {/* Youth Response Section */}
            <Divider sx={{ my: 1 }} />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Youth Response
            </Typography>

            <TextField
              fullWidth
              label="Youth Statement"
              multiline
              rows={2}
              value={formData.youth_statement}
              onChange={(e) => setFormData({ ...formData, youth_statement: e.target.value })}
            />

            <FormControl fullWidth>
              <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Response Type</FormLabel>
              <Select
                value={formData.resident_response_id}
                onChange={(e) => setFormData({ ...formData, resident_response_id: e.target.value as number })}
              >
                <MenuItem value={0}>Select response...</MenuItem>
                {residentResponses.map(r => (
                  <MenuItem key={r.id} value={r.id}>
                    {r.response_type}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Staff Section */}
            <Divider sx={{ my: 1 }} />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Issuing Staff
            </Typography>

            <FormControl fullWidth>
              <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Staff Member</FormLabel>
              <Select
                value={formData.issuing_staff_id}
                onChange={(e) => setFormData({ ...formData, issuing_staff_id: e.target.value as number })}
              >
                <MenuItem value={0}>Select staff...</MenuItem>
                {staff.map(s => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.first_name} {s.last_name} ({s.position})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Board Hearing Section */}
            <Divider sx={{ my: 1 }} />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Disciplinary Board
            </Typography>

            <FormControl>
              <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Board Hearing Conducted</FormLabel>
              <Select
                value={formData.board_hearing_conducted ? 'yes' : 'no'}
                onChange={(e) => setFormData({ ...formData, board_hearing_conducted: e.target.value === 'yes' })}
              >
                <MenuItem value="no">No</MenuItem>
                <MenuItem value="yes">Yes</MenuItem>
              </Select>
            </FormControl>

            {formData.board_hearing_conducted && (
              <>
                <TextField
                  fullWidth
                  label="Board Hearing Date"
                  type="date"
                  value={formData.board_hearing_date}
                  onChange={(e) => setFormData({ ...formData, board_hearing_date: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                />

                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Board Outcome</FormLabel>
                  <Select
                    value={formData.board_outcome_id}
                    onChange={(e) => setFormData({ ...formData, board_outcome_id: e.target.value as number })}
                  >
                    <MenuItem value={0}>Select outcome...</MenuItem>
                    {boardOutcomes.map(o => (
                      <MenuItem key={o.id} value={o.id}>
                        {o.outcome_type}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <TextField
                  fullWidth
                  label="Board Notes"
                  multiline
                  rows={2}
                  value={formData.board_notes}
                  onChange={(e) => setFormData({ ...formData, board_notes: e.target.value })}
                />
              </>
            )}

            {/* Status Section */}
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

            {/* PDF Rename Notice */}
            {editingWriteup?.pdf_filename && 
             editingWriteup?.status === 'Draft' && 
             (formData.status === 'Submitted' || formData.status === 'Pending_Board_Review') && (
              <Alert severity="info" sx={{ mt: 2 }}>
                <strong>Note:</strong> When you save this writeup, the PDF will be automatically renamed to: 
                <br />
                <Typography variant="body2" sx={{ fontFamily: 'monospace', mt: 1 }}>
                  Youth_{getYouthName(formData.youth_id).replace(' ', '_')}_
                  {new Date(formData.incident_date).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }).replace(/\//g, '')}_{formData.incident_time.replace(':', '')}.pdf
                </Typography>
              </Alert>
            )}
          </Box>
            </Grid>

            {/* Right Side: Preview */}
            <Grid item xs={12} md={6} sx={{ p: 3, backgroundColor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50', overflowY: 'auto', maxHeight: '80vh' }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
                📄 Writeup Preview
              </Typography>
              
              {/* Show PDF if available, otherwise show formatted preview */}
              {editingWriteup?.pdf_filename ? (
                <Box sx={{ width: '100%', height: 'calc(80vh - 100px)' }}>
                  <iframe
                    src={`${apiClient.getWriteupPDFUrl(editingWriteup.id)}#toolbar=0`}
                    type="application/pdf"
                    style={{
                      width: '100%',
                      height: '100%',
                      border: '1px solid',
                      borderColor: theme.palette.divider,
                      borderRadius: '4px',
                    }}
                    title="Writeup PDF Preview"
                  />
                </Box>
              ) : (
              <Paper elevation={3} sx={{ p: 3, backgroundColor: 'background.paper' }}>
                {/* Preview Header */}
                <Box sx={{ mb: 3, pb: 2, borderBottom: 2, borderColor: 'primary.main' }}>
                  <Typography variant="h5" sx={{ fontWeight: 'bold', color: 'primary.main', mb: 1 }}>
                    INCIDENT WRITEUP
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Status: {formData.status}
                  </Typography>
                </Box>

                {/* Youth Information */}
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 0.5, color: 'text.secondary' }}>
                    YOUTH:
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {formData.youth_id ? getYouthName(formData.youth_id) : 'Not selected'}
                  </Typography>
                </Box>

                {/* Offense Information */}
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 0.5, color: 'text.secondary' }}>
                    OFFENSE:
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {formData.offense_category_id ? getOffenseName(formData.offense_category_id) : 'Not selected'}
                  </Typography>
                  {formData.offense_category_id > 0 && (
                    <Chip
                      label={`${getOffensePoints(formData.offense_category_id)} Points`}
                      size="small"
                      color="primary"
                      sx={{ mt: 1 }}
                    />
                  )}
                </Box>

                {/* Incident Details */}
                <Divider sx={{ my: 2 }} />
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: 'text.secondary' }}>
                    INCIDENT DETAILS:
                  </Typography>
                  <Box sx={{ pl: 2 }}>
                    <Typography variant="body2" sx={{ mb: 0.5 }}>
                      <strong>Date:</strong> {formData.incident_date ? new Date(formData.incident_date).toLocaleDateString() : 'Not set'}
                      {formData.incident_time && ` at ${formData.incident_time}`}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>Location:</strong> {formData.incident_location || 'Not specified'}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      <strong>Description:</strong>
                    </Typography>
                    <Paper variant="outlined" sx={{ p: 1.5, mt: 0.5, backgroundColor: 'action.hover' }}>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                        {formData.incident_description || 'No description provided'}
                      </Typography>
                    </Paper>
                  </Box>
                </Box>

                {/* Youth Statement */}
                {formData.youth_statement && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: 'text.secondary' }}>
                      YOUTH STATEMENT:
                    </Typography>
                    <Paper variant="outlined" sx={{ p: 1.5, backgroundColor: 'action.hover' }}>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                        {formData.youth_statement}
                      </Typography>
                    </Paper>
                  </Box>
                )}

                {/* Response Type */}
                {formData.resident_response_id > 0 && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 0.5, color: 'text.secondary' }}>
                      RESPONSE TYPE:
                    </Typography>
                    <Typography variant="body2">
                      {residentResponses.find(r => r.id === formData.resident_response_id)?.response_type || 'Unknown'}
                    </Typography>
                  </Box>
                )}

                {/* Staff Information */}
                <Divider sx={{ my: 2 }} />
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 0.5, color: 'text.secondary' }}>
                    ISSUING STAFF:
                  </Typography>
                  <Typography variant="body2">
                    {formData.issuing_staff_id ? 
                      staff.find(s => s.id === formData.issuing_staff_id)?.first_name + ' ' + 
                      staff.find(s => s.id === formData.issuing_staff_id)?.last_name + 
                      ' (' + staff.find(s => s.id === formData.issuing_staff_id)?.position + ')'
                      : 'Not assigned'}
                  </Typography>
                </Box>

                {/* Board Information */}
                {formData.board_hearing_conducted && (
                  <>
                    <Divider sx={{ my: 2 }} />
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: 'text.secondary' }}>
                        DISCIPLINARY BOARD:
                      </Typography>
                      <Box sx={{ pl: 2 }}>
                        {formData.board_hearing_date && (
                          <Typography variant="body2" sx={{ mb: 0.5 }}>
                            <strong>Hearing Date:</strong> {new Date(formData.board_hearing_date).toLocaleDateString()}
                          </Typography>
                        )}
                        {formData.board_outcome_id > 0 && (
                          <Typography variant="body2" sx={{ mb: 1 }}>
                            <strong>Outcome:</strong> {boardOutcomes.find(o => o.id === formData.board_outcome_id)?.outcome_type || 'Unknown'}
                          </Typography>
                        )}
                        {formData.board_notes && (
                          <>
                            <Typography variant="body2" sx={{ mt: 1 }}>
                              <strong>Notes:</strong>
                            </Typography>
                            <Paper variant="outlined" sx={{ p: 1.5, mt: 0.5, backgroundColor: 'action.hover' }}>
                              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                                {formData.board_notes}
                              </Typography>
                            </Paper>
                          </>
                        )}
                      </Box>
                    </Box>
                  </>
                )}

                {/* Footer */}
                <Divider sx={{ my: 2 }} />
                <Typography variant="caption" color="textSecondary" sx={{ fontStyle: 'italic', display: 'block', textAlign: 'center' }}>
                  This is a preview of how the writeup will appear
                </Typography>
              </Paper>
              )}
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            onClick={handleSaveWriteup}
            variant="contained"
            color="primary"
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : editingWriteup ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default Writeups
