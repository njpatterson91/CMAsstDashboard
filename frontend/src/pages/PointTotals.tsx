import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Card,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  FormControlLabel,
  Checkbox,
  ToggleButton,
  ToggleButtonGroup,
  Chip,
  Grid,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import {
  Assessment as AssessmentIcon,
  Refresh as RefreshIcon,
  FilterList as FilterIcon,
} from '@mui/icons-material'
import { apiClient } from '../services/api'

interface PointTotal {
  youth_id: number
  first_name: string
  last_name: string
  full_name: string
  security_level: string | null
  total_points: number
}

const PointTotals: React.FC = () => {
  const theme = useTheme()
  const [pointTotals, setPointTotals] = useState<PointTotal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Filters
  const [startDate, setStartDate] = useState<string>('')
  const [endDate, setEndDate] = useState<string>('')
  const [includeDraft, setIncludeDraft] = useState<boolean>(true)
  const [includePending, setIncludePending] = useState<boolean>(true)
  const [securityLevel, setSecurityLevel] = useState<string | null>('all')

  // Stats
  const [totalPoints, setTotalPoints] = useState<number>(0)
  const [youthCount, setYouthCount] = useState<number>(0)

  const fetchPointTotals = async () => {
    try {
      setLoading(true)
      setError(null)

      // Build query params
      const params = new URLSearchParams()
      if (startDate) params.append('start_date', startDate)
      if (endDate) params.append('end_date', endDate)
      params.append('include_draft', includeDraft.toString())
      params.append('include_pending', includePending.toString())
      if (securityLevel && securityLevel !== 'all') params.append('security_level', securityLevel)

      const response = await apiClient.get(`/writeups/point-totals/?${params.toString()}`)
      const data = response.data as PointTotal[]
      
      setPointTotals(data)
      setYouthCount(data.length)
      setTotalPoints(data.reduce((sum, youth) => sum + youth.total_points, 0))
    } catch (err) {
      console.error('Error fetching point totals:', err)
      setError('Failed to load point totals')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPointTotals()
  }, [])

  const handleApplyFilters = () => {
    fetchPointTotals()
  }

  const handleClearFilters = () => {
    setStartDate('')
    setEndDate('')
    setIncludeDraft(true)
    setIncludePending(true)
    setSecurityLevel('all')
    setTimeout(fetchPointTotals, 100)
  }

  const handleSecurityLevelChange = (
    _event: React.MouseEvent<HTMLElement>,
    newLevel: string | null,
  ) => {
    if (newLevel !== null) {
      setSecurityLevel(newLevel)
    }
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <AssessmentIcon sx={{ fontSize: 40, mr: 2, color: theme.palette.primary.main }} />
        <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
          Point Totals
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Filters Card */}
      <Card sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <FilterIcon sx={{ mr: 1 }} />
          <Typography variant="h6">Filters</Typography>
        </Box>
        
        <Grid container spacing={2}>
          {/* Date Range */}
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              label="Start Date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              size="small"
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              label="End Date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              size="small"
            />
          </Grid>

          {/* Security Level Toggle */}
          <Grid item xs={12} md={6}>
            <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
              Security Level
            </Typography>
            <ToggleButtonGroup
              value={securityLevel}
              exclusive
              onChange={handleSecurityLevelChange}
              size="small"
              fullWidth
            >
              <ToggleButton value="all">All</ToggleButton>
              <ToggleButton value="Staff Secure">Staff Secure</ToggleButton>
              <ToggleButton value="Hardware Secure">Hardware Secure</ToggleButton>
            </ToggleButtonGroup>
          </Grid>

          {/* Status Checkboxes */}
          <Grid item xs={12}>
            <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
              Include Status Types
            </Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={includeDraft}
                    onChange={(e) => setIncludeDraft(e.target.checked)}
                    color="primary"
                  />
                }
                label="Draft"
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={includePending}
                    onChange={(e) => setIncludePending(e.target.checked)}
                    color="primary"
                  />
                }
                label="Pending Board Review"
              />
              <Typography variant="caption" sx={{ ml: 2, display: 'flex', alignItems: 'center', color: 'text.secondary' }}>
                (Submitted and Closed are always included)
              </Typography>
            </Box>
          </Grid>

          {/* Action Buttons */}
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant="contained"
                startIcon={<FilterIcon />}
                onClick={handleApplyFilters}
              >
                Apply Filters
              </Button>
              <Button
                variant="outlined"
                onClick={handleClearFilters}
              >
                Clear Filters
              </Button>
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={fetchPointTotals}
              >
                Refresh
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Card>

      {/* Stats Summary */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h4" sx={{ fontWeight: 700, color: theme.palette.primary.main }}>
              {youthCount}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Total Youth
            </Typography>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h4" sx={{ fontWeight: 700, color: theme.palette.error.main }}>
              {totalPoints}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Total Points
            </Typography>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h4" sx={{ fontWeight: 700, color: theme.palette.warning.main }}>
              {youthCount > 0 ? Math.round(totalPoints / youthCount) : 0}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Average Points
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Point Totals Table */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: theme.palette.mode === 'light' ? '#f5f5f5' : '#2a2a2a' }}>
                <TableCell sx={{ fontWeight: 600 }}>#</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Youth Name</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Security Level</TableCell>
                <TableCell sx={{ fontWeight: 600 }} align="right">Total Points</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 8 }}>
                    <CircularProgress />
                    <Typography variant="body2" sx={{ mt: 2 }}>
                      Loading point totals...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : pointTotals.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 8 }}>
                    <Typography variant="body1" color="text.secondary">
                      No writeups found for the selected filters
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                pointTotals.map((youth, index) => (
                  <TableRow
                    key={youth.youth_id}
                    sx={{
                      '&:hover': { backgroundColor: theme.palette.action.hover },
                      backgroundColor: index % 2 === 0 
                        ? theme.palette.mode === 'light' ? '#fafafa' : '#1e1e1e'
                        : 'transparent'
                    }}
                  >
                    <TableCell>{index + 1}</TableCell>
                    <TableCell>
                      <Typography variant="body1" sx={{ fontWeight: 500 }}>
                        {youth.full_name}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {youth.security_level ? (
                        <Chip
                          label={youth.security_level}
                          size="small"
                          color={youth.security_level === 'Staff Secure' ? 'primary' : 'secondary'}
                          variant="outlined"
                        />
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          Not Set
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right">
                      <Typography
                        variant="h6"
                        sx={{
                          fontWeight: 700,
                          color: youth.total_points >= 200
                            ? theme.palette.error.main
                            : youth.total_points >= 100
                            ? theme.palette.warning.main
                            : theme.palette.success.main
                        }}
                      >
                        {youth.total_points}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  )
}

export default PointTotals
