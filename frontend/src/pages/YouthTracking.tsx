import React, { useEffect, useState } from 'react'
import { useTheme } from '@mui/material/styles'
import {
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Alert,
  IconButton,
  Chip,
  Typography,
  Avatar,
  Input,
  MenuItem,
} from '@mui/material'
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  Image as ImageIcon,
} from '@mui/icons-material'
import { apiClient } from '../services/api'
import { Youth, Staff, JSW } from '../types'
import { getErrorMessage } from '../utils/errorHandler'

const YouthTracking: React.FC = () => {
  const theme = useTheme()
  const [youth, setYouth] = useState<Youth[]>([])
  const [staff, setStaff] = useState<Staff[]>([])
  const [jsws, setJsws] = useState<JSW[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openDialog, setOpenDialog] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string>('')
  const [searchQuery, setSearchQuery] = useState('')
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    date_of_arrival: '',
    security_level: 'Hardware Secure',
    jsw_id: '',
    case_manager_id: '',
    therapist_id: '',
  })

  useEffect(() => {
    fetchYouth()
    fetchStaff()
    fetchJSW()
  }, [])

  const fetchYouth = async () => {
    try {
      setLoading(true)
      setError('')
      const response = await apiClient.listYouth()
      setYouth(response.data)
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load youth records'))
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const fetchStaff = async () => {
    try {
      const response = await apiClient.listStaff()
      setStaff(response.data)
    } catch (err) {
      console.error('Failed to load staff:', err)
    }
  }

  const fetchJSW = async () => {
    try {
      const response = await apiClient.listJSW()
      setJsws(response.data)
    } catch (err) {
      console.error('Failed to load JSW:', err)
    }
  }

  const handleOpenDialog = (youthRecord?: Youth) => {
    if (youthRecord) {
      setEditingId(youthRecord.id)
      setFormData({
        first_name: youthRecord.first_name,
        last_name: youthRecord.last_name,
        date_of_birth: youthRecord.date_of_birth?.split('T')[0] || '',
        date_of_arrival: youthRecord.date_of_arrival?.split('T')[0] || '',
        security_level: youthRecord.security_level || 'Hardware Secure',
        jsw_id: youthRecord.jsw_id?.toString() || '',
        case_manager_id: youthRecord.case_manager_id?.toString() || '',
        therapist_id: youthRecord.therapist_id?.toString() || '',
      })
      setPhotoPreview(youthRecord.photo_path || '')
    } else {
      setEditingId(null)
      setFormData({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        date_of_arrival: '',
        security_level: 'Hardware Secure',
        jsw_id: '',
        case_manager_id: '',
        therapist_id: '',
      })
      setPhotoPreview('')
    }
    setPhotoFile(null)
    setOpenDialog(true)
  }

  const handleCloseDialog = () => {
    setOpenDialog(false)
    setEditingId(null)
    setPhotoFile(null)
    setPhotoPreview('')
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setPhotoFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSave = async () => {
    try {
      // Convert string IDs to numbers or null
      const dataToSave = {
        ...formData,
        jsw_id: formData.jsw_id ? parseInt(formData.jsw_id) : null,
        case_manager_id: formData.case_manager_id ? parseInt(formData.case_manager_id) : null,
        therapist_id: formData.therapist_id ? parseInt(formData.therapist_id) : null,
      }

      let youthId: number
      if (editingId) {
        await apiClient.updateYouth(editingId, dataToSave)
        youthId = editingId
      } else {
        const response = await apiClient.createYouth(dataToSave)
        youthId = response.data.id
      }

      // Upload photo if selected
      if (photoFile) {
        await apiClient.uploadYouthPhoto(youthId, photoFile)
      }

      fetchYouth()
      handleCloseDialog()
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save youth record'))
      console.error(err)
    }
  }

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this youth record?')) {
      return
    }
    try {
      await apiClient.deleteYouth(id)
      fetchYouth()
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete youth record'))
      console.error(err)
    }
  }

  const getSecurityColor = (level: string | undefined) => {
    switch (level) {
      case 'Hardware Secure':
        return 'success'
      case 'Staff Secure':
        return 'error'
      default:
        return 'default'
    }
  }

  const getStaffName = (staffId: number | undefined) => {
    if (!staffId) return '-'
    const staffMember = staff.find(s => s.id === staffId)
    return staffMember ? `${staffMember.first_name} ${staffMember.last_name}` : '-'
  }

  const getJSWName = (jswId: number | undefined) => {
    if (!jswId) return '-'
    const jsw = jsws.find(j => j.id === jswId)
    return jsw ? `${jsw.first_name} ${jsw.last_name}` : '-'
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
          Youth Tracking
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenDialog()}>
          Add Youth
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField
            fullWidth
            placeholder="Search youth by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            variant="outlined"
            size="small"
            inputProps={{
              autoCorrect: 'off',
              spellCheck: 'false'
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <TableContainer component={Paper}>
            <Table>
              <TableHead sx={{ backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[100] }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600, width: 60 }}>Photo</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Date of Birth</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Arrival Date</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Security Level</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>JSW</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Case Manager</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Therapist</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(() => {
                  const filteredYouth = youth.filter((record) =>
                    `${record.first_name} ${record.last_name}`.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  
                  return filteredYouth.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} align="center" sx={{ py: 3 }}>
                        <Typography color="textSecondary">
                          {searchQuery ? 'No matching youth records found' : 'No youth records found'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredYouth.map((record) => (
                    <TableRow key={record.id} hover>
                      <TableCell>
                        <Avatar
                          src={record.photo_path}
                          sx={{ width: 40, height: 40, bgcolor: 'primary.main' }}
                        >
                          {record.first_name?.charAt(0)}
                        </Avatar>
                      </TableCell>
                      <TableCell>
                        {record.first_name} {record.last_name}
                      </TableCell>
                      <TableCell>
                        {record.date_of_birth ? new Date(record.date_of_birth).toLocaleDateString() : '-'}
                      </TableCell>
                      <TableCell>
                        {record.date_of_arrival ? new Date(record.date_of_arrival).toLocaleDateString() : '-'}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={record.security_level || 'N/A'}
                          color={getSecurityColor(record.security_level)}
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>{getJSWName(record.jsw_id)}</TableCell>
                      <TableCell>{getStaffName(record.case_manager_id)}</TableCell>
                      <TableCell>{getStaffName(record.therapist_id)}</TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          onClick={() => handleOpenDialog(record)}
                          color="primary"
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleDelete(record.id)}
                          color="error"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                    ))
                  )
                })()}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {editingId ? 'Edit Youth' : 'Add New Youth'}
            <IconButton onClick={handleCloseDialog} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            {/* Photo Upload */}
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
              <Avatar
                src={photoPreview}
                sx={{ width: 80, height: 80, bgcolor: 'primary.main' }}
              >
                {formData.first_name?.charAt(0) || <ImageIcon />}
              </Avatar>
              <Box>
                <Input
                  type="file"
                  inputProps={{ accept: 'image/*' }}
                  onChange={handlePhotoChange}
                  sx={{ display: 'none' }}
                  id="photo-input"
                />
                <label htmlFor="photo-input">
                  <Button
                    variant="outlined"
                    component="span"
                    size="small"
                    startIcon={<ImageIcon />}
                  >
                    Upload Photo
                  </Button>
                </label>
              </Box>
            </Box>

            <TextField
              fullWidth
              label="First Name"
              name="first_name"
              value={formData.first_name}
              onChange={handleInputChange}
              required
              inputProps={{
                autoCorrect: 'off',
                spellCheck: 'false'
              }}
            />
            <TextField
              fullWidth
              label="Last Name"
              name="last_name"
              value={formData.last_name}
              onChange={handleInputChange}
              required
              inputProps={{
                autoCorrect: 'off',
                spellCheck: 'false'
              }}
            />
            <TextField
              fullWidth
              label="Date of Birth"
              name="date_of_birth"
              type="date"
              value={formData.date_of_birth}
              onChange={handleInputChange}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              fullWidth
              label="Date of Arrival"
              name="date_of_arrival"
              type="date"
              value={formData.date_of_arrival}
              onChange={handleInputChange}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              fullWidth
              select
              label="Security Level"
              name="security_level"
              value={formData.security_level}
              onChange={handleInputChange}
              SelectProps={{
                native: true,
              }}
            >
              <option value="Hardware Secure">Hardware Secure</option>
              <option value="Staff Secure">Staff Secure</option>
            </TextField>

            <TextField
              fullWidth
              select
              label="JSW (Juvenile Services Worker)"
              name="jsw_id"
              value={formData.jsw_id}
              onChange={handleInputChange}
            >
              <MenuItem value="">None</MenuItem>
              {jsws.map((jsw) => (
                <MenuItem key={jsw.id} value={jsw.id}>
                  {jsw.first_name} {jsw.last_name}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              fullWidth
              select
              label="Case Manager"
              name="case_manager_id"
              value={formData.case_manager_id}
              onChange={handleInputChange}
            >
              <MenuItem value="">None</MenuItem>
              {staff
                .filter((s) => s.position === 'Case Manager')
                .map((staffMember) => (
                  <MenuItem key={staffMember.id} value={staffMember.id}>
                    {staffMember.first_name} {staffMember.last_name}
                  </MenuItem>
                ))}
            </TextField>

            <TextField
              fullWidth
              select
              label="Therapist"
              name="therapist_id"
              value={formData.therapist_id}
              onChange={handleInputChange}
            >
              <MenuItem value="">None</MenuItem>
              {staff
                .filter((s) => s.position === 'Therapist')
                .map((staffMember) => (
                  <MenuItem key={staffMember.id} value={staffMember.id}>
                    {staffMember.first_name} {staffMember.last_name}
                  </MenuItem>
                ))}
            </TextField>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSave} variant="contained">
            {editingId ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default YouthTracking
