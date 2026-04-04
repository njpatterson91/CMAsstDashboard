import React, { useState, useEffect, Fragment } from 'react'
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
  IconButton,
  Collapse,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import {
  Assessment as AssessmentIcon,
  Refresh as RefreshIcon,
  FilterList as FilterIcon,
  KeyboardArrowDown as ExpandIcon,
  KeyboardArrowUp as CollapseIcon,
} from '@mui/icons-material'
import { apiClient } from '../services/api'

interface WriteupDetail {
  writeup_id: number
  incident_date: string | null
  incident_location: string | null
  offense_category: string | null
  category_type: string | null
  original_points: number
  effective_points: number
  board_outcome: string | null
  is_dropped: boolean
  is_reduced: boolean
  status: string
  issuing_staff_name: string | null
  incident_description: string | null
}

interface PointTotalDetail {
  youth_id: number
  first_name: string
  last_name: string
  full_name: string
  security_level: string | null
  phase: string | null
  date_off_red: string | null
  total_points: number
  writeup_count: number
  active_writeup_count: number
  writeups: WriteupDetail[]
}

const PointTotals: React.FC = () => {
  const theme = useTheme()
  const [pointTotals, setPointTotals] = useState<PointTotalDetail[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expandedYouth, setExpandedYouth] = useState<Set<number>>(new Set())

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

      const params = new URLSearchParams()
      if (startDate) params.append('start_date', startDate)
      if (endDate) params.append('end_date', endDate)
      params.append('include_draft', includeDraft.toString())
      params.append('include_pending', includePending.toString())
      if (securityLevel && securityLevel !== 'all') params.append('security_level', securityLevel)

      const response = await apiClient.get(`/writeups/point-totals-detail/?${params.toString()}`)
      const data = response.data as PointTotalDetail[]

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

  const toggleExpand = (youthId: number) => {
    setExpandedYouth(prev => {
      const next = new Set(prev)
      if (next.has(youthId)) {
        next.delete(youthId)
      } else {
        next.add(youthId)
      }
      return next
    })
  }

  const expandAll = () => {
    setExpandedYouth(new Set(pointTotals.map(y => y.youth_id)))
  }

  const collapseAll = () => {
    setExpandedYouth(new Set())
  }

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—'
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })
    } catch {
      return dateStr
    }
  }

  // Alternating row colors for CSV feel
  const rowBg = (index: number) =>
    index % 2 === 0
      ? theme.palette.mode === 'light' ? '#f8f9fa' : '#1e1e1e'
      : theme.palette.mode === 'light' ? '#ffffff' : '#252525'

  const detailBg = theme.palette.mode === 'light' ? '#f0f4f8' : '#1a1a2e'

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
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button variant="contained" startIcon={<FilterIcon />} onClick={handleApplyFilters}>
                Apply Filters
              </Button>
              <Button variant="outlined" onClick={handleClearFilters}>
                Clear Filters
              </Button>
              <Button variant="outlined" startIcon={<RefreshIcon />} onClick={fetchPointTotals}>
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
            <Typography variant="body2" color="text.secondary">Total Youth</Typography>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h4" sx={{ fontWeight: 700, color: theme.palette.error.main }}>
              {totalPoints}
            </Typography>
            <Typography variant="body2" color="text.secondary">Total Points</Typography>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h4" sx={{ fontWeight: 700, color: theme.palette.warning.main }}>
              {youthCount > 0 ? Math.round(totalPoints / youthCount) : 0}
            </Typography>
            <Typography variant="body2" color="text.secondary">Average Points</Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Expand / Collapse controls */}
      {!loading && pointTotals.length > 0 && (
        <Box sx={{ display: 'flex', gap: 1, mb: 1, justifyContent: 'flex-end' }}>
          <Button size="small" onClick={expandAll}>Expand All</Button>
          <Button size="small" onClick={collapseAll}>Collapse All</Button>
        </Box>
      )}

      {/* Point Totals Table */}
      <Card sx={{ overflow: 'hidden' }}>
        <TableContainer>
          <Table size="small" sx={{ '& td, & th': { borderRight: `1px solid ${theme.palette.divider}`, whiteSpace: 'nowrap', px: 1.5, py: 0.75 }, '& td:last-child, & th:last-child': { borderRight: 'none' } }}>
            <TableHead>
              <TableRow sx={{ backgroundColor: theme.palette.mode === 'light' ? '#e0e0e0' : '#333' }}>
                <TableCell sx={{ fontWeight: 700, width: 40 }} />
                <TableCell sx={{ fontWeight: 700, width: 40 }}>#</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Youth Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Security Level</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Phase</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Date off Red</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="center">Writeups</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Total Points</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} />
                    <Typography variant="body2" sx={{ mt: 1 }}>Loading...</Typography>
                  </TableCell>
                </TableRow>
              ) : pointTotals.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <Typography variant="body1" color="text.secondary">
                      No writeups found for the selected filters
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                pointTotals.map((youth, index) => {
                  const isExpanded = expandedYouth.has(youth.youth_id)
                  return (
                    <Fragment key={youth.youth_id}>
                      {/* Summary row */}
                      <TableRow
                        onClick={() => toggleExpand(youth.youth_id)}
                        sx={{
                          cursor: 'pointer',
                          backgroundColor: youth.total_points >= 300
                            ? theme.palette.mode === 'light' ? 'rgba(211, 47, 47, 0.15)' : 'rgba(244, 67, 54, 0.20)'
                            : rowBg(index),
                          '&:hover': {
                            backgroundColor: youth.total_points >= 300
                              ? theme.palette.mode === 'light' ? 'rgba(211, 47, 47, 0.25)' : 'rgba(244, 67, 54, 0.30)'
                              : theme.palette.action.hover,
                          },
                          fontWeight: 600,
                        }}
                      >
                        <TableCell sx={{ width: 40, p: 0, textAlign: 'center' }}>
                          <IconButton size="small" sx={{ p: 0.25 }} aria-label="Toggle details">
                            {isExpanded ? <CollapseIcon fontSize="small" /> : <ExpandIcon fontSize="small" />}
                          </IconButton>
                        </TableCell>
                        <TableCell>{index + 1}</TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {youth.full_name}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
                            {youth.security_level || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
                            {youth.phase || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
                            {youth.date_off_red ? formatDate(youth.date_off_red) : '—'}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <Typography variant="body2">
                            {youth.active_writeup_count}
                            {youth.writeup_count !== youth.active_writeup_count && (
                              <Typography component="span" variant="caption" sx={{ color: 'text.secondary', ml: 0.5 }}>
                                ({youth.writeup_count - youth.active_writeup_count} dropped)
                              </Typography>
                            )}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 700,
                              color: youth.total_points >= 300
                                ? theme.palette.error.main
                                : youth.total_points >= 200
                                ? theme.palette.warning.main
                                : youth.total_points >= 100
                                ? theme.palette.warning.light
                                : theme.palette.text.primary,
                            }}
                          >
                            {youth.total_points}
                          </Typography>
                        </TableCell>
                      </TableRow>

                      {/* Expanded detail rows */}
                      <TableRow>
                        <TableCell colSpan={8} sx={{ p: 0, border: 0 }}>
                          <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                            <Box sx={{ backgroundColor: detailBg }}>
                              <Table size="small" sx={{ '& td, & th': { borderRight: `1px solid ${theme.palette.divider}`, whiteSpace: 'nowrap', px: 1.5, py: 0.5, fontSize: '0.78rem' }, '& td:last-child, & th:last-child': { borderRight: 'none' } }}>
                                <TableHead>
                                  <TableRow sx={{ backgroundColor: theme.palette.mode === 'light' ? '#d6dce4' : '#2a2a3e' }}>
                                    <TableCell sx={{ fontWeight: 600, width: 80 }} />
                                    <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>Offense</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>Type</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>Staff</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>Outcome</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }} align="right">Points</TableCell>
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {youth.writeups.map((w) => (
                                    <TableRow
                                      key={w.writeup_id}
                                      sx={{
                                        opacity: w.is_dropped ? 0.5 : 1,
                                        textDecoration: w.is_dropped ? 'line-through' : 'none',
                                        '&:hover': { backgroundColor: theme.palette.action.hover },
                                      }}
                                    >
                                      <TableCell />
                                      <TableCell>{formatDate(w.incident_date)}</TableCell>
                                      <TableCell sx={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {w.offense_category || '—'}
                                      </TableCell>
                                      <TableCell>
                                        {w.category_type ? (
                                          <Chip
                                            label={w.category_type}
                                            size="small"
                                            sx={{
                                              height: 20,
                                              fontSize: '0.7rem',
                                              backgroundColor: w.category_type === 'Major Offense SIR'
                                                ? theme.palette.error.main
                                                : theme.palette.warning.main,
                                              color: '#fff',
                                            }}
                                          />
                                        ) : '—'}
                                      </TableCell>
                                      <TableCell>{w.issuing_staff_name || '—'}</TableCell>
                                      <TableCell>
                                        <Typography variant="caption">{w.status?.replace(/_/g, ' ') || '—'}</Typography>
                                      </TableCell>
                                      <TableCell>
                                        {w.board_outcome ? (
                                          <Chip
                                            label={w.board_outcome}
                                            size="small"
                                            sx={{
                                              height: 20,
                                              fontSize: '0.7rem',
                                              fontWeight: 600,
                                              backgroundColor: w.is_dropped
                                                ? theme.palette.error.dark
                                                : w.is_reduced
                                                ? theme.palette.info.main
                                                : theme.palette.success.main,
                                              color: '#fff',
                                            }}
                                          />
                                        ) : (
                                          <Typography variant="caption" color="text.secondary">Pending</Typography>
                                        )}
                                      </TableCell>
                                      <TableCell align="right">
                                        {w.is_dropped ? (
                                          <Typography variant="caption" sx={{ fontWeight: 600, color: theme.palette.error.main }}>
                                            0
                                            <Typography component="span" variant="caption" sx={{ ml: 0.5, textDecoration: 'line-through', color: 'text.disabled' }}>
                                              {w.original_points}
                                            </Typography>
                                          </Typography>
                                        ) : w.is_reduced ? (
                                          <Typography variant="caption" sx={{ fontWeight: 600, color: theme.palette.info.main }}>
                                            25
                                            <Typography component="span" variant="caption" sx={{ ml: 0.5, textDecoration: 'line-through', color: 'text.disabled' }}>
                                              {w.original_points}
                                            </Typography>
                                          </Typography>
                                        ) : (
                                          <Typography variant="caption" sx={{ fontWeight: 600 }}>
                                            {w.effective_points}
                                          </Typography>
                                        )}
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </Box>
                          </Collapse>
                        </TableCell>
                      </TableRow>
                    </Fragment>
                  )
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  )
}

export default PointTotals
