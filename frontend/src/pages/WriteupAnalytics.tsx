import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Card,
  Grid,
  FormControl,
  Select,
  MenuItem,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Autocomplete,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormLabel,
  Checkbox,
  FormControlLabel,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import {
  Assessment as AssessmentIcon,
  TrendingUp as TrendingUpIcon,
  People as PeopleIcon,
  Warning as WarningIcon,
  Refresh as RefreshIcon,
  List as ListIcon,
  BarChart as ChartIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
} from '@mui/icons-material'
import { apiClient } from '../services/api'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

interface Writeup {
  id: number
  youth_id: number
  offense_category_id: number
  incident_date: string
  incident_time?: string
  incident_location?: string
  incident_description?: string
  youth_statement?: string
  issuing_staff_id?: number
  issuing_staff_name?: string
  resident_response_id?: number
  board_outcome_id?: number
  board_hearing_conducted?: boolean
  board_hearing_date?: string
  board_notes?: string
  staff_notes?: string
  status: string
  pdf_filename?: string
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

interface Youth {
  id: number
  first_name: string
  last_name: string
  room_assignments?: Array<{ dorm: string; pod: number }>
}

interface OffenseCategory {
  id: number
  category_name: string
  category_type: string
}

interface Staff {
  id: number
  first_name: string
  last_name: string
}

interface Filters {
  startDate: string
  endDate: string
  youthId: number | null
  dorm: string
  pod: string
  offenseCategoryId: number | null
  status: string
  staffId: number | null
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D']
const STATUS_COLORS: Record<string, string> = {
  Draft: '#9E9E9E',
  Submitted: '#2196F3',
  Pending_Board_Review: '#FF9800',
  Closed: '#4CAF50',
}

const WriteupAnalytics: React.FC = () => {
  const theme = useTheme()
  const [writeups, setWriteups] = useState<Writeup[]>([])
  const [youths, setYouths] = useState<Youth[]>([])
  const [offenseCategories, setOffenseCategories] = useState<OffenseCategory[]>([])
  const [staff, setStaff] = useState<Staff[]>([])
  const [residentResponses, setResidentResponses] = useState<ResidentResponse[]>([])
  const [boardOutcomes, setBoardOutcomes] = useState<DisciplinaryBoardOutcome[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Table view state
  const [showTable, setShowTable] = useState(false)
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(25)

  // Edit dialog state
  const [openEditDialog, setOpenEditDialog] = useState(false)
  const [editingWriteup, setEditingWriteup] = useState<Writeup | null>(null)
  const [formData, setFormData] = useState<any>({})
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  // Filters
  const [filters, setFilters] = useState<Filters>({
    startDate: new Date(new Date().setMonth(new Date().getMonth() - 3)).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    youthId: null,
    dorm: 'all',
    pod: 'all',
    offenseCategoryId: null,
    status: 'all',
    staffId: null,
  })

  useEffect(() => {
    loadAllData()
  }, [])

  const loadAllData = async () => {
    setLoading(true)
    try {
      const [writeupRes, youthRes, categoriesRes, staffRes, roomsRes, responsesRes, outcomesRes] = await Promise.all([
        apiClient.get('/writeups/'),
        apiClient.get('/youth/'),
        apiClient.get('/writeups/offense-categories/'),
        apiClient.get('/staff/'),
        apiClient.get('/room-assignments/'),
        apiClient.get('/writeups/resident-responses/'),
        apiClient.get('/writeups/board-outcomes/'),
      ])

      // Validate responses are arrays
      const validateArrayResponse = (res: any, name: string) => {
        if (!Array.isArray(res.data)) {
          console.error(`${name} response is not an array:`, res.data)
          return []
        }
        return res.data
      }

      const writeupData = validateArrayResponse(writeupRes, 'Writeups')
      const youthData = validateArrayResponse(youthRes, 'Youth')
      const categoryData = validateArrayResponse(categoriesRes, 'Categories')
      const staffData = validateArrayResponse(staffRes, 'Staff')
      const roomData = validateArrayResponse(roomsRes, 'Rooms')
      const responseData = validateArrayResponse(responsesRes, 'Resident Responses')
      const outcomeData = validateArrayResponse(outcomesRes, 'Board Outcomes')

      // Attach room assignments to youths
      const youthsWithRooms = youthData.map((youth: Youth) => ({
        ...youth,
        room_assignments: roomData.filter((r: any) => r.youth_id === youth.id),
      }))

      setWriteups(writeupData)
      setYouths(youthsWithRooms)
      setOffenseCategories(categoryData)
      setStaff(staffData)
      setResidentResponses(responseData)
      setBoardOutcomes(outcomeData)
    } catch (err: any) {
      console.error('Load data error:', err)
      setError(err.response?.data?.detail || 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  // Filter writeups based on current filters
  const filteredWriteups = writeups.filter((w) => {
    const incidentDate = new Date(w.incident_date)
    const startDate = new Date(filters.startDate)
    const endDate = new Date(filters.endDate + 'T23:59:59')

    if (incidentDate < startDate || incidentDate > endDate) return false
    if (filters.youthId && w.youth_id !== filters.youthId) return false
    if (filters.offenseCategoryId && w.offense_category_id !== filters.offenseCategoryId) return false
    if (filters.status !== 'all' && w.status !== filters.status) return false
    if (filters.staffId && w.issuing_staff_id !== filters.staffId) return false

    // Filter by dorm/pod
    if (filters.dorm !== 'all' || filters.pod !== 'all') {
      const youth = youths.find((y) => y.id === w.youth_id)
      if (!youth || !youth.room_assignments || youth.room_assignments.length === 0) return false

      const currentRoom = youth.room_assignments[youth.room_assignments.length - 1]
      if (filters.dorm !== 'all' && currentRoom.dorm !== filters.dorm) return false
      if (filters.pod !== 'all' && currentRoom.pod !== parseInt(filters.pod)) return false
    }

    return true
  })

  // Calculate statistics
  const totalWriteups = filteredWriteups.length
  const avgPerMonth =
    totalWriteups /
    Math.max(
      1,
      (new Date(filters.endDate).getTime() - new Date(filters.startDate).getTime()) / (1000 * 60 * 60 * 24 * 30)
    )
  const uniqueYouths = new Set(filteredWriteups.map((w) => w.youth_id)).size

  // Writeups over time data
  const writeupsByMonth: Record<string, number> = {}
  filteredWriteups.forEach((w) => {
    const month = new Date(w.incident_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
    writeupsByMonth[month] = (writeupsByMonth[month] || 0) + 1
  })
  const timelineData = Object.entries(writeupsByMonth)
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime())

  // Writeups by offense category
  const offenseCategoryData = offenseCategories
    .map((cat) => ({
      name: cat.category_name,
      count: filteredWriteups.filter((w) => w.offense_category_id === cat.id).length,
    }))
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  // Writeups by dorm
  const dormData: Record<string, number> = {}
  filteredWriteups.forEach((w) => {
    const youth = youths.find((y) => y.id === w.youth_id)
    if (youth && youth.room_assignments && youth.room_assignments.length > 0) {
      const dorm = youth.room_assignments[youth.room_assignments.length - 1].dorm
      dormData[dorm] = (dormData[dorm] || 0) + 1
    }
  })
  const dormChartData = Object.entries(dormData).map(([dorm, count]) => ({ dorm, count }))

  // Top youth with most writeups
  const youthCounts: Record<number, number> = {}
  filteredWriteups.forEach((w) => {
    youthCounts[w.youth_id] = (youthCounts[w.youth_id] || 0) + 1
  })
  const topYouthData = Object.entries(youthCounts)
    .map(([youthId, count]) => {
      const youth = youths.find((y) => y.id === parseInt(youthId))
      return {
        name: youth ? `${youth.first_name} ${youth.last_name}` : 'Unknown',
        count,
      }
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  // Status distribution
  const statusData: Record<string, number> = {}
  filteredWriteups.forEach((w) => {
    statusData[w.status] = (statusData[w.status] || 0) + 1
  })
  const statusChartData = Object.entries(statusData).map(([status, count]) => ({ status, count }))

  // Day of week distribution
  const dayOfWeekData = Array.from({ length: 7 }, (_, i) => ({
    day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i],
    count: 0,
  }))
  filteredWriteups.forEach((w) => {
    const dayIndex = new Date(w.incident_date).getDay()
    dayOfWeekData[dayIndex].count++
  })

  const uniqueDorms = [...new Set(youths.flatMap((y) => y.room_assignments?.map((r) => r.dorm) || []))]
  const uniquePods = [...new Set(youths.flatMap((y) => y.room_assignments?.map((r) => r.pod) || []))]

  const handleEditWriteup = async (writeupId: number) => {
    try {
      setLoading(true)
      const response = await apiClient.get(`/writeups/${writeupId}`)
      const writeup = response.data
      
      setEditingWriteup(writeup)
      setFormData({
        youth_id: writeup.youth_id || 0,
        offense_category_id: writeup.offense_category_id || 0,
        incident_date: writeup.incident_date?.split('T')[0] || new Date().toISOString().split('T')[0],
        incident_time: writeup.incident_time || '09:00',
        incident_location: writeup.incident_location || '',
        incident_description: writeup.incident_description || '',
        youth_statement: writeup.youth_statement || '',
        issuing_staff_id: writeup.issuing_staff_id || 0,
        resident_response_id: writeup.resident_response_id || 0,
        board_hearing_conducted: writeup.board_hearing_conducted || false,
        board_hearing_date: writeup.board_hearing_date?.split('T')[0] || '',
        board_notes: writeup.board_notes || '',
        board_outcome_id: writeup.board_outcome_id || 0,
        staff_notes: writeup.staff_notes || '',
        status: writeup.status,
      })
      setFormErrors({})
      setOpenEditDialog(true)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load writeup details')
    } finally {
      setLoading(false)
    }
  }

  const handleCloseEditDialog = () => {
    setOpenEditDialog(false)
    setEditingWriteup(null)
    setFormData({})
    setFormErrors({})
  }

  const validateForm = () => {
    const errors: Record<string, string> = {}
    if (!formData.youth_id) errors.youth_id = 'Youth is required'
    if (!formData.offense_category_id) errors.offense_category_id = 'Offense category is required'
    if (!formData.incident_date) errors.incident_date = 'Incident date is required'
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSaveWriteup = async () => {
    if (!validateForm() || !editingWriteup) return

    setSaving(true)
    try {
      // Prepare data with proper formatting
      const dataToSend = {
        youth_id: formData.youth_id || null,
        offense_category_id: formData.offense_category_id || null,
        incident_date: formData.incident_date ? `${formData.incident_date}T${formData.incident_time || '09:00'}:00` : null,
        incident_time: formData.incident_time || null,
        incident_location: formData.incident_location || null,
        incident_description: formData.incident_description || null,
        youth_statement: formData.youth_statement || null,
        issuing_staff_id: formData.issuing_staff_id && formData.issuing_staff_id !== 0 ? formData.issuing_staff_id : null,
        resident_response_id: formData.resident_response_id && formData.resident_response_id !== 0 ? formData.resident_response_id : null,
        board_hearing_conducted: formData.board_hearing_conducted || false,
        board_hearing_date: formData.board_hearing_date ? `${formData.board_hearing_date}T09:00:00` : null,
        board_notes: formData.board_notes || null,
        board_outcome_id: formData.board_outcome_id && formData.board_outcome_id !== 0 ? formData.board_outcome_id : null,
        staff_notes: formData.staff_notes || null,
        status: formData.status || null,
      }

      await apiClient.put(`/writeups/${editingWriteup.id}`, dataToSend)
      setSuccess('Writeup updated successfully')
      await loadAllData()
      handleCloseEditDialog()
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      console.error('Save error:', err.response?.data)
      // Extract error message safely
      const errorDetail = err.response?.data?.detail
      const errorMsg = typeof errorDetail === 'string' 
        ? errorDetail 
        : Array.isArray(errorDetail) 
          ? errorDetail.map((e: any) => e.msg).join(', ')
          : 'Failed to update writeup'
      setError(errorMsg)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteWriteup = async (writeupId: number) => {
    if (!confirm('Are you sure you want to delete this writeup? This action cannot be undone.')) {
      return
    }

    try {
      await apiClient.delete(`/writeups/${writeupId}`)
      setSuccess('Writeup deleted successfully')
      // Reload data to reflect deletion
      await loadAllData()
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Failed to delete writeup'
      setError(errorMsg)
    }
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
            Writeup Analytics
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Comprehensive writeup data analysis and visualization
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant={showTable ? 'outlined' : 'contained'}
            startIcon={showTable ? <ChartIcon /> : <ListIcon />}
            onClick={() => {
              setShowTable(!showTable)
              setPage(0)
            }}
          >
            {showTable ? 'Show Charts' : 'View List'}
          </Button>
          <Button variant="contained" startIcon={<RefreshIcon />} onClick={loadAllData}>
            Refresh
          </Button>
        </Box>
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

      {/* Filters */}
      <Card sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
          Filters
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              label="Start Date"
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              label="End Date"
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Autocomplete
              options={youths}
              getOptionLabel={(option) => `${option.first_name} ${option.last_name}`}
              renderInput={(params) => <TextField {...params} label="Youth" />}
              onChange={(_, value) => setFilters({ ...filters, youthId: value?.id || null })}
            />
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth>
              <Select
                value={filters.dorm}
                onChange={(e) => setFilters({ ...filters, dorm: e.target.value })}
                displayEmpty
              >
                <MenuItem value="all">All Dorms</MenuItem>
                {uniqueDorms.sort().map((dorm) => (
                  <MenuItem key={dorm} value={dorm}>
                    {dorm}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth>
              <Select
                value={filters.pod}
                onChange={(e) => setFilters({ ...filters, pod: e.target.value })}
                displayEmpty
              >
                <MenuItem value="all">All Pods</MenuItem>
                {uniquePods.sort((a, b) => a - b).map((pod) => (
                  <MenuItem key={pod} value={pod.toString()}>
                    Pod {pod}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Autocomplete
              options={offenseCategories}
              getOptionLabel={(option) => option.category_name}
              renderInput={(params) => <TextField {...params} label="Offense Category" />}
              onChange={(_, value) => setFilters({ ...filters, offenseCategoryId: value?.id || null })}
            />
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth>
              <Select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                displayEmpty
              >
                <MenuItem value="all">All Statuses</MenuItem>
                <MenuItem value="Draft">Draft</MenuItem>
                <MenuItem value="Submitted">Submitted</MenuItem>
                <MenuItem value="Pending_Board_Review">Pending Board Review</MenuItem>
                <MenuItem value="Closed">Closed</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Autocomplete
              options={staff}
              getOptionLabel={(option) => `${option.first_name} ${option.last_name}`}
              renderInput={(params) => <TextField {...params} label="Issuing Staff" />}
              onChange={(_, value) => setFilters({ ...filters, staffId: value?.id || null })}
            />
          </Grid>
        </Grid>
      </Card>

      {/* Summary Stats */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ p: 3, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h4" sx={{ color: 'white', fontWeight: 700 }}>
                  {totalWriteups}
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                  Total Writeups
                </Typography>
              </Box>
              <WarningIcon sx={{ fontSize: 48, color: 'rgba(255,255,255,0.3)' }} />
            </Box>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ p: 3, background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h4" sx={{ color: 'white', fontWeight: 700 }}>
                  {avgPerMonth.toFixed(1)}
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                  Avg Per Month
                </Typography>
              </Box>
              <TrendingUpIcon sx={{ fontSize: 48, color: 'rgba(255,255,255,0.3)' }} />
            </Box>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ p: 3, background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h4" sx={{ color: 'white', fontWeight: 700 }}>
                  {uniqueYouths}
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                  Youth Involved
                </Typography>
              </Box>
              <PeopleIcon sx={{ fontSize: 48, color: 'rgba(255,255,255,0.3)' }} />
            </Box>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ p: 3, background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h4" sx={{ color: 'white', fontWeight: 700 }}>
                  {uniqueYouths > 0 ? (totalWriteups / uniqueYouths).toFixed(1) : 0}
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                  Avg Per Youth
                </Typography>
              </Box>
              <AssessmentIcon sx={{ fontSize: 48, color: 'rgba(255,255,255,0.3)' }} />
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* Detailed Writeup Table */}
      {showTable ? (
        <Card sx={{ mb: 3 }}>
          <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Filtered Writeups ({filteredWriteups.length} records)
            </Typography>
          </Box>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Youth</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Offense</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Location</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Issuing Staff</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Dorm/Pod</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 600 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredWriteups.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 3 }}>
                      <Typography color="textSecondary">No writeups match the selected filters</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredWriteups
                    .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                    .map((writeup) => {
                      const youth = youths.find((y) => y.id === writeup.youth_id)
                      const offense = offenseCategories.find((o) => o.id === writeup.offense_category_id)
                      const staffMember = staff.find((s) => s.id === writeup.issuing_staff_id)
                      const room = youth?.room_assignments?.[youth.room_assignments.length - 1]

                      return (
                        <TableRow key={writeup.id} hover>
                          <TableCell>
                            {new Date(writeup.incident_date).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </TableCell>
                          <TableCell>
                            {youth ? `${youth.first_name} ${youth.last_name}` : 'Unknown'}
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" sx={{ maxWidth: 200 }}>
                              {offense?.category_name || 'Unknown'}
                            </Typography>
                            {offense && (
                              <Typography variant="caption" color="textSecondary">
                                {offense.category_type}
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell>{writeup.incident_location || 'N/A'}</TableCell>
                          <TableCell>
                            {staffMember
                              ? `${staffMember.first_name} ${staffMember.last_name}`
                              : 'Unknown'}
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={writeup.status.replace('_', ' ')}
                              size="small"
                              sx={{
                                backgroundColor: STATUS_COLORS[writeup.status] || '#9E9E9E',
                                color: 'white',
                              }}
                            />
                          </TableCell>
                          <TableCell>
                            {room ? (
                              <Box>
                                <Typography variant="body2">{room.dorm}</Typography>
                                <Typography variant="caption" color="textSecondary">
                                  Pod {room.pod}
                                </Typography>
                              </Box>
                            ) : (
                              'N/A'
                            )}
                          </TableCell>
                          <TableCell align="center">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => handleEditWriteup(writeup.id)}
                              title="Edit writeup"
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => handleDeleteWriteup(writeup.id)}
                              title="Delete writeup"
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      )
                    })
                )}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            rowsPerPageOptions={[25, 50, 100]}
            component="div"
            count={filteredWriteups.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10))
              setPage(0)
            }}
          />
        </Card>
      ) : null}

      {/* Charts */}
      {!showTable && (
      <Grid container spacing={3}>
        {/* Writeups Over Time */}
        <Grid item xs={12} lg={8}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Writeups Over Time
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={timelineData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="count" stroke="#8884d8" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </Grid>

        {/* Status Distribution */}
        <Grid item xs={12} lg={4}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Status Distribution
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusChartData}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {statusChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.status] || COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Grid>

        {/* Top Offense Categories */}
        <Grid item xs={12} lg={6}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Top Offense Categories
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={offenseCategoryData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={150} />
                <Tooltip />
                <Bar dataKey="count" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Grid>

        {/* Top Youth */}
        <Grid item xs={12} lg={6}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Top Youth (Most Writeups)
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={topYouthData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={120} />
                <Tooltip />
                <Bar dataKey="count" fill="#82ca9d" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Grid>

        {/* Writeups by Dorm */}
        <Grid item xs={12} md={6}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Writeups by Dorm
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dormChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="dorm" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#FFBB28" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Grid>

        {/* Day of Week Distribution */}
        <Grid item xs={12} md={6}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Writeups by Day of Week
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dayOfWeekData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#FF8042" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Grid>
      </Grid>
      )}

      {/* Edit Writeup Dialog */}
      <Dialog open={openEditDialog} onClose={handleCloseEditDialog} maxWidth="xl" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Edit Writeup
          <IconButton onClick={handleCloseEditDialog} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 0, height: '80vh' }}>
          <Grid container sx={{ height: '100%' }}>
            {/* Left Side: Edit Form */}
            <Grid item xs={12} md={editingWriteup?.pdf_filename ? 6 : 12} sx={{ p: 3, overflowY: 'auto', height: '100%' }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Edit Writeup Details
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <FormControl fullWidth error={!!formErrors.youth_id}>
                    <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Youth *</FormLabel>
                    <Select
                      value={formData.youth_id || 0}
                      onChange={(e) => {
                        setFormData({ ...formData, youth_id: e.target.value })
                        setFormErrors({ ...formErrors, youth_id: '' })
                      }}
                    >
                      <MenuItem value={0}>Select a youth...</MenuItem>
                      {youths.map((y) => (
                        <MenuItem key={y.id} value={y.id}>
                          {y.first_name} {y.last_name}
                        </MenuItem>
                      ))}
                    </Select>
                    {formErrors.youth_id && (
                      <Typography variant="caption" color="error">{formErrors.youth_id}</Typography>
                    )}
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <FormControl fullWidth error={!!formErrors.offense_category_id}>
                    <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Offense Category *</FormLabel>
                    <Autocomplete
                      options={offenseCategories}
                      getOptionLabel={(option) => `${option.category_name} (${option.category_type})`}
                      value={offenseCategories.find((cat) => cat.id === formData.offense_category_id) || null}
                      onChange={(event, value) => {
                        setFormData({ ...formData, offense_category_id: value?.id || null })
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
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    type="date"
                    label="Incident Date *"
                    value={formData.incident_date || ''}
                    onChange={(e) => {
                      setFormData({ ...formData, incident_date: e.target.value })
                      setFormErrors({ ...formErrors, incident_date: '' })
                    }}
                    error={!!formErrors.incident_date}
                    helperText={formErrors.incident_date}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    type="time"
                    label="Incident Time"
                    value={formData.incident_time || ''}
                    onChange={(e) => setFormData({ ...formData, incident_time: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Incident Location"
                    value={formData.incident_location || ''}
                    onChange={(e) => setFormData({ ...formData, incident_location: e.target.value })}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Incident Description"
                    value={formData.incident_description || ''}
                    onChange={(e) => setFormData({ ...formData, incident_description: e.target.value })}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    label="Youth Statement"
                    value={formData.youth_statement || ''}
                    onChange={(e) => setFormData({ ...formData, youth_statement: e.target.value })}
                  />
                </Grid>

                <Grid item xs={12}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Issuing Staff</FormLabel>
                    <Select
                      value={formData.issuing_staff_id || 0}
                      onChange={(e) => setFormData({ ...formData, issuing_staff_id: e.target.value })}
                    >
                      <MenuItem value={0}>Select staff...</MenuItem>
                      {staff.map((s) => (
                        <MenuItem key={s.id} value={s.id}>
                          {s.first_name} {s.last_name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Status</FormLabel>
                    <Select
                      value={formData.status || 'Draft'}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    >
                      <MenuItem value="Draft">Draft</MenuItem>
                      <MenuItem value="Submitted">Submitted</MenuItem>
                      <MenuItem value="Pending_Board_Review">Pending Board Review</MenuItem>
                      <MenuItem value="Closed">Closed</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Resident Response</FormLabel>
                    <Select
                      value={formData.resident_response_id || 0}
                      onChange={(e) => setFormData({ ...formData, resident_response_id: e.target.value })}
                    >
                      <MenuItem value={0}>Not selected</MenuItem>
                      {residentResponses.map((r) => (
                        <MenuItem key={r.id} value={r.id}>
                          {r.response_type}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={formData.board_hearing_conducted || false}
                        onChange={(e) => setFormData({ ...formData, board_hearing_conducted: e.target.checked })}
                      />
                    }
                    label="Board Hearing Conducted"
                  />
                </Grid>

                {formData.board_hearing_conducted && (
                  <>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        type="date"
                        label="Board Hearing Date"
                        value={formData.board_hearing_date || ''}
                        onChange={(e) => setFormData({ ...formData, board_hearing_date: e.target.value })}
                        InputLabelProps={{ shrink: true }}
                      />
                    </Grid>

                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth>
                        <FormLabel sx={{ mb: 1, fontWeight: 500 }}>Board Outcome</FormLabel>
                        <Select
                          value={formData.board_outcome_id || 0}
                          onChange={(e) => setFormData({ ...formData, board_outcome_id: e.target.value })}
                        >
                          <MenuItem value={0}>Not selected</MenuItem>
                          {boardOutcomes.map((o) => (
                            <MenuItem key={o.id} value={o.id}>
                              {o.outcome_type}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        multiline
                        rows={2}
                        label="Board Notes"
                        value={formData.board_notes || ''}
                        onChange={(e) => setFormData({ ...formData, board_notes: e.target.value })}
                      />
                    </Grid>
                  </>
                )}

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    label="Staff Notes"
                    value={formData.staff_notes || ''}
                    onChange={(e) => setFormData({ ...formData, staff_notes: e.target.value })}
                  />
                </Grid>
              </Grid>
            </Grid>

            {/* Right Side: PDF Preview */}
            {editingWriteup?.pdf_filename && (
              <Grid item xs={12} md={6} sx={{ p: 3, backgroundColor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50', overflowY: 'auto', height: '100%' }}>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
                  📄 Writeup Preview
                </Typography>
                <Box sx={{ width: '100%', height: 'calc(100% - 50px)' }}>
                  <iframe
                    src={`${apiClient.getWriteupPDFUrl(editingWriteup.id)}#toolbar=0`}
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
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCloseEditDialog}>Cancel</Button>
          <Button
            onClick={handleSaveWriteup}
            variant="contained"
            disabled={saving}
          >
            {saving ? <CircularProgress size={20} /> : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default WriteupAnalytics
