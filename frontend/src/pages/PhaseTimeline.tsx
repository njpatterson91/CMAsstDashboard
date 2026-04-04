import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormGroup,
  FormControlLabel,
  Checkbox,
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Tab,
  Chip,
  Divider,
  TextField,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import {
  Upload as UploadIcon,
  Download as DownloadIcon,
  Timeline as TimelineIcon,
  Refresh as RefreshIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { apiClient } from '../services/api'
import { downloadBlob } from '../utils/downloadBlob'
import { getErrorMessage } from '../utils/errorHandler'
import { ConfirmDialog } from '../components/common'
import { usePhaseTimelineRecords } from '../hooks/queries/usePhaseTimeline'
import { useQueryClient } from '@tanstack/react-query'

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
)

import type { PhaseTimelineData, PhaseRecord } from '../hooks/queries/usePhaseTimeline'

const PhaseTimeline: React.FC = () => {
  const theme = useTheme()
  
  const queryClient = useQueryClient()

  // React Query for phase timeline data
  const { data: queryData, isLoading: queryLoading, refetch } = usePhaseTimelineRecords()
  const data = queryData && queryData.records.length > 0 ? queryData : null

  // State
  const [files, setFiles] = useState<File[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  
  // Filters
  const [selectedYouth, setSelectedYouth] = useState<string>('')
  const [compareYouth, setCompareYouth] = useState<string[]>([])
  const [selectedSecurityTypes, setSelectedSecurityTypes] = useState<string[]>([])
  const [viewMode, setViewMode] = useState<'weekly' | 'running' | 'phase'>('weekly')
  const [showTable, setShowTable] = useState(false)
  const [startDate, setStartDate] = useState<string>('')
  const [endDate, setEndDate] = useState<string>('')
  const [confirmClearAll, setConfirmClearAll] = useState(false)
  const [confirmDeleteWeek, setConfirmDeleteWeek] = useState<string | null>(null)

  // Generate Phase Sheet state
  const [generateStartDate, setGenerateStartDate] = useState<string>('')
  const [generateEndDate, setGenerateEndDate] = useState<string>('')
  const [generating, setGenerating] = useState(false)

  // Set default filters when data first loads
  useEffect(() => {
    if (data && !selectedYouth && data.youth_names.length > 0) {
      setSelectedYouth(data.youth_names[0])
      setSelectedSecurityTypes(data.security_types)
    }
  }, [data, selectedYouth])

  // Handle file selection
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      setFiles(Array.from(event.target.files))
      setError(null)
    }
  }

  // Upload and parse files
  const handleUpload = async () => {
    if (files.length === 0) {
      setError('Please select at least one Excel file')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const formData = new FormData()
      files.forEach(file => {
        formData.append('files', file)
      })

      const response = await apiClient.post(
        '/phase-timeline/upload',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      )

      const result = response.data as { total_records: number; youth_count: number; youth_names?: string[]; warnings?: string[] }
      
      // Build detailed success message
      let successMessage = `Successfully uploaded ${files.length} file(s)\n\n`
      successMessage += `📊 ${result.total_records} phase records added\n`
      successMessage += `👥 ${result.youth_count} youth had phase data added\n\n`
      
      if (result.youth_names && result.youth_names.length > 0) {
        successMessage += `Youth with records:\n${result.youth_names.join(', ')}`
      }
      
      if (result.warnings && result.warnings.length > 0) {
        successMessage += `\n\n⚠️ Warnings:\n${result.warnings.join('\n')}`
      }
      
      setSuccess(successMessage)
      
      // Reload all saved data from database
      await queryClient.invalidateQueries({ queryKey: ['phase-timeline-records'] })
    } catch (err: unknown) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  // Export data
  const handleExport = async () => {
    if (!data || data.records.length === 0) {
      setError('No data available to export')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await apiClient.get(
        '/phase-timeline/export-from-db',
        {
          responseType: 'blob',
        }
      )

      downloadBlob(response.data as BlobPart, 'phase_timeline_export.xlsx')

      setSuccess('Timeline data exported successfully')
    } catch (err: unknown) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  // Generate Phase Sheet
  const handleGeneratePhaseSheet = async () => {
    if (!generateStartDate || !generateEndDate) {
      setError('Please select both start and end dates')
      return
    }

    setGenerating(true)
    setError(null)
    setSuccess(null)

    try {
      const response = await apiClient.get(
        '/phase-timeline/generate-phase-sheet',
        {
          params: { start_date: generateStartDate, end_date: generateEndDate },
          responseType: 'blob',
        }
      )

      const contentDisposition = response.headers['content-disposition'] || ''
      const filenameMatch = contentDisposition.match(/filename="?(.+?)"?$/)
      const filename = filenameMatch
        ? filenameMatch[1]
        : `Phase Sheet ${generateStartDate} to ${generateEndDate}.xlsx`

      downloadBlob(response.data as BlobPart, filename)

      setSuccess(`Phase Sheet generated and downloaded: ${filename}`)
    } catch (err: unknown) {
      setError(getErrorMessage(err))
    } finally {
      setGenerating(false)
    }
  }

  // Helper function to format date as YYYY-MM-DD
  const formatDate = (date: Date): string => {
    return date.toISOString().split('T')[0]
  }

  // Helper function to format date string without timezone conversion
  const formatDateString = (dateStr: string | null): string => {
    if (!dateStr) return '-'
    
    // Parse YYYY-MM-DD directly without timezone conversion
    const [year, month, day] = dateStr.split('T')[0].split('-')
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
    
    return date.toLocaleDateString()
  }

  // Set date range to last N weeks (Monday to Sunday)
  const setLastNWeeks = (weeks: number) => {
    const today = new Date()
    const dayOfWeek = today.getDay() // 0 = Sunday, 1 = Monday, etc.
    
    // Find the Monday of the current week
    let currentMonday = new Date(today)
    if (dayOfWeek === 0) {
      // If today is Sunday, go back 6 days to get Monday
      currentMonday.setDate(currentMonday.getDate() - 6)
    } else {
      // Go back to Monday of current week
      currentMonday.setDate(currentMonday.getDate() - (dayOfWeek - 1))
    }
    
    // Find the Sunday of the current week
    const currentSunday = new Date(currentMonday)
    currentSunday.setDate(currentSunday.getDate() + 6)
    
    // Start is N weeks before current Monday
    const start = new Date(currentMonday)
    start.setDate(start.getDate() - ((weeks - 1) * 7))
    
    setStartDate(formatDate(start))
    setEndDate(formatDate(currentSunday))
  }

  // Clear date filters
  const clearDateFilters = () => {
    setStartDate('')
    setEndDate('')
  }

  // Clear all data from database
  const handleClearData = async () => {
    setConfirmClearAll(true)
  }

  const handleConfirmClearData = async () => {
    setConfirmClearAll(false)
    setLoading(true)
    setError(null)

    try {
      await apiClient.delete('/phase-timeline/records')
      setSuccess('All phase timeline data has been cleared')
      await queryClient.invalidateQueries({ queryKey: ['phase-timeline-records'] })
      setSelectedYouth('')
      setSelectedSecurityTypes([])
      setStartDate('')
      setEndDate('')
    } catch (err: unknown) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  // Delete a specific week's data
  const handleDeleteWeek = async (weekStartDate: string | null) => {
    if (!weekStartDate) return
    setConfirmDeleteWeek(weekStartDate)
  }

  const handleConfirmDeleteWeek = async () => {
    if (!confirmDeleteWeek) return
    const weekStartDate = confirmDeleteWeek
    setConfirmDeleteWeek(null)

    setLoading(true)
    setError(null)

    try {
      const formattedDate = formatDateString(weekStartDate)
      const response = await apiClient.delete<{ count: number }>(`/phase-timeline/records/week/${weekStartDate}`)
      setSuccess(`Successfully deleted ${response.data.count} record(s) for week of ${formattedDate}`)
      
      // Reload data
      await queryClient.invalidateQueries({ queryKey: ['phase-timeline-records'] })
    } catch (err: unknown) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  // Get unique weeks from filtered records
  const getUniqueWeeks = (): string[] => {
    if (!data) return []
    const weeks = new Set<string>()
    getFilteredRecords().forEach(record => {
      if (record.week_start) {
        weeks.add(record.week_start)
      }
    })
    return Array.from(weeks).sort().reverse()
  }

  // Filter records based on selections
  const getFilteredRecords = (): PhaseRecord[] => {
    if (!data) return []
    
    let filtered = data.records.filter(
      record =>
        record.youth_name === selectedYouth &&
        selectedSecurityTypes.includes(record.security_type)
    )

    // Apply date range filter if set
    if (startDate || endDate) {
      filtered = filtered.filter(record => {
        if (!record.week_start) return false
        
        const weekStart = new Date(record.week_start)
        
        if (startDate && endDate) {
          const start = new Date(startDate)
          const end = new Date(endDate)
          return weekStart >= start && weekStart <= end
        } else if (startDate) {
          const start = new Date(startDate)
          return weekStart >= start
        } else if (endDate) {
          const end = new Date(endDate)
          return weekStart <= end
        }
        
        return true
      })
    }

    // Sort by week start date
    filtered.sort((a, b) => {
      const dateA = a.week_start ? new Date(a.week_start).getTime() : 0
      const dateB = b.week_start ? new Date(b.week_start).getTime() : 0
      return dateA - dateB
    })

    return filtered
  }

  // Calculate summary metrics
  const getSummaryMetrics = () => {
    const filtered = getFilteredRecords()
    const uniqueWeeks = new Set(filtered.map(r => r.week_start).filter(Boolean)).size
    const totalLost = filtered.reduce((sum, r) => sum + r.points_lost, 0)
    
    return {
      weeks: uniqueWeeks || filtered.length,
      totalLost: Math.round(totalLost),
    }
  }

  // Prepare chart data
  const COMPARE_COLORS = [
    { border: 'rgb(54, 162, 235)', bg: 'rgba(54, 162, 235, 0.2)' },
    { border: 'rgb(153, 102, 255)', bg: 'rgba(153, 102, 255, 0.2)' },
    { border: 'rgb(255, 205, 86)', bg: 'rgba(255, 205, 86, 0.2)' },
    { border: 'rgb(75, 192, 192)', bg: 'rgba(75, 192, 192, 0.2)' },
    { border: 'rgb(255, 159, 64)', bg: 'rgba(255, 159, 64, 0.2)' },
  ]

  const getRecordsForYouth = (youthName: string): PhaseRecord[] => {
    if (!data) return []
    let filtered = data.records.filter(
      (record) => record.youth_name === youthName && selectedSecurityTypes.includes(record.security_type),
    )
    if (startDate || endDate) {
      filtered = filtered.filter((record) => {
        if (!record.week_start) return false
        const weekStart = new Date(record.week_start)
        if (startDate && endDate) return weekStart >= new Date(startDate) && weekStart <= new Date(endDate)
        if (startDate) return weekStart >= new Date(startDate)
        if (endDate) return weekStart <= new Date(endDate)
        return true
      })
    }
    filtered.sort((a, b) => (a.week_start ? new Date(a.week_start).getTime() : 0) - (b.week_start ? new Date(b.week_start).getTime() : 0))
    return filtered
  }

  const getChartData = () => {
    const filtered = getFilteredRecords()
    
    const labels = filtered.map(r => 
      r.week_start ? formatDateString(r.week_start) : r.source_file
    )

    const parsePhase = (phaseStr: string | null): number | null => {
      if (!phaseStr) return null
      if (phaseStr.toUpperCase().includes('RED LEVEL')) return 0
      const phaseMatch = phaseStr.match(/(\d+)(?:\((\d+)\))?/)
      if (!phaseMatch) return null
      const phaseNum = parseInt(phaseMatch[1], 10)
      const weekNum = phaseMatch[2] ? parseInt(phaseMatch[2], 10) : 1
      return phaseNum + (weekNum / 100)
    }

    const getMetric = (r: PhaseRecord) => {
      if (viewMode === 'weekly') return r.points_lost
      if (viewMode === 'running') return r.running_lost
      return parsePhase(r.phase)
    }

    const primaryLabel = viewMode === 'weekly' ? 'Points Lost' : viewMode === 'running' ? 'Running Total Lost' : 'Phase Level'
    const primaryColor = viewMode === 'weekly'
      ? { border: 'rgb(255, 99, 132)', bg: 'rgba(255, 99, 132, 0.2)' }
      : viewMode === 'running'
      ? { border: 'rgb(255, 159, 64)', bg: 'rgba(255, 159, 64, 0.2)' }
      : { border: 'rgb(75, 192, 192)', bg: 'rgba(75, 192, 192, 0.2)' }

    const datasets: { label: string; data: (number | null)[]; borderColor: string; backgroundColor: string; tension: number; borderDash?: number[]; spanGaps?: boolean }[] = [
      {
        label: `${selectedYouth} — ${primaryLabel}`,
        data: filtered.map(getMetric),
        borderColor: primaryColor.border,
        backgroundColor: primaryColor.bg,
        tension: 0.1,
        ...(viewMode === 'phase' ? { spanGaps: true } : {}),
      },
    ]

    // Add overlay datasets for compared youth
    compareYouth.forEach((name, idx) => {
      const records = getRecordsForYouth(name)
      const color = COMPARE_COLORS[idx % COMPARE_COLORS.length]
      datasets.push({
        label: `${name} — ${primaryLabel}`,
        data: labels.map((lbl) => {
          const rec = records.find((r) => (r.week_start ? formatDateString(r.week_start) : r.source_file) === lbl)
          return rec ? getMetric(rec) : null
        }),
        borderColor: color.border,
        backgroundColor: color.bg,
        borderDash: [5, 5],
        tension: 0.1,
        ...(viewMode === 'phase' ? { spanGaps: true } : {}),
      })
    })

    return { labels, datasets }
  }

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: viewMode === 'weekly' ? 'Weekly Points' : viewMode === 'running' ? 'Running Totals' : 'Phase Progression',
      },
    },
    scales: {
      y: {
        beginAtZero: viewMode !== 'phase',
        ticks: {
          stepSize: viewMode === 'phase' ? 0.01 : undefined,
          callback: viewMode === 'phase' ? function(value: number | string) {
            // Convert decimal back to phase notation for display
            const numValue = typeof value === 'string' ? parseFloat(value) : value
            if (numValue === 0) return 'RED LEVEL'
            const phaseNum = Math.floor(numValue)
            const weekNum = Math.round((numValue - phaseNum) * 100)
            return weekNum > 0 ? `${phaseNum}(${weekNum})` : `${phaseNum}`
          } : undefined,
        },
        title: {
          display: viewMode === 'phase',
          text: viewMode === 'phase' ? 'Phase Level' : undefined,
        },
      },
    },
  }

  const metrics = data ? getSummaryMetrics() : null
  const chartData = data && selectedYouth ? getChartData() : null

  return (
    <>
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <TimelineIcon sx={{ fontSize: 40, mr: 2, color: theme.palette.primary.main }} />
        <Typography variant="h4" component="h1">
          Phase Timeline Builder
        </Typography>
      </Box>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Upload weekly Phase Sheet Excel files to track youth progress over time
      </Typography>

      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" onClose={() => setSuccess(null)} sx={{ mb: 2, whiteSpace: 'pre-line' }}>
          {success}
        </Alert>
      )}

      {/* File Upload Section */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Upload Phase Sheets
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Button
              variant="outlined"
              component="label"
              startIcon={<UploadIcon />}
              disabled={loading}
            >
              Select Files
              <input
                type="file"
                hidden
                multiple
                accept=".xlsx,.xls"
                onChange={handleFileChange}
              />
            </Button>
            <Typography variant="caption" color="text.secondary">
              Excel files (.xlsx, .xls)
            </Typography>
            
            {files.length > 0 && (
              <Typography variant="body2">
                {files.length} file(s) selected
              </Typography>
            )}
            
            <Button
              variant="contained"
              onClick={handleUpload}
              disabled={files.length === 0 || loading}
            >
              {loading ? <CircularProgress size={24} /> : 'Parse Files'}
            </Button>
            
            {data && data.records.length > 0 && (
              <Button
                variant="outlined"
                color="error"
                onClick={handleClearData}
                disabled={loading}
                startIcon={<DeleteIcon />}
              >
                Clear All Data
              </Button>
            )}
          </Box>

          {files.length > 0 && (
            <Box sx={{ mt: 2 }}>
              {files.map((file, index) => (
                <Chip
                  key={index}
                  label={file.name}
                  size="small"
                  sx={{ mr: 1, mb: 1 }}
                />
              ))}
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Generate Phase Sheet Section */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Generate Phase Sheet
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Auto-generate a Phase Sheet Excel file from youth data and writeup points for a given week.
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <TextField
              label="Week Start"
              type="date"
              size="small"
              value={generateStartDate}
              onChange={(e) => setGenerateStartDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ width: 180 }}
            />
            <TextField
              label="Week End"
              type="date"
              size="small"
              value={generateEndDate}
              onChange={(e) => setGenerateEndDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ width: 180 }}
            />
            <Button
              variant="outlined"
              size="small"
              onClick={() => {
                const today = new Date()
                const dayOfWeek = today.getDay()
                const monday = new Date(today)
                if (dayOfWeek === 0) {
                  monday.setDate(monday.getDate() - 6)
                } else {
                  monday.setDate(monday.getDate() - (dayOfWeek - 1))
                }
                const sunday = new Date(monday)
                sunday.setDate(sunday.getDate() + 6)
                setGenerateStartDate(monday.toISOString().split('T')[0])
                setGenerateEndDate(sunday.toISOString().split('T')[0])
              }}
            >
              This Week
            </Button>
            <Button
              variant="outlined"
              size="small"
              onClick={() => {
                const today = new Date()
                const dayOfWeek = today.getDay()
                const thisMonday = new Date(today)
                if (dayOfWeek === 0) {
                  thisMonday.setDate(thisMonday.getDate() - 6)
                } else {
                  thisMonday.setDate(thisMonday.getDate() - (dayOfWeek - 1))
                }
                const lastMonday = new Date(thisMonday)
                lastMonday.setDate(lastMonday.getDate() - 7)
                const lastSunday = new Date(lastMonday)
                lastSunday.setDate(lastSunday.getDate() + 6)
                setGenerateStartDate(lastMonday.toISOString().split('T')[0])
                setGenerateEndDate(lastSunday.toISOString().split('T')[0])
              }}
            >
              Last Week
            </Button>
            <Button
              variant="contained"
              startIcon={generating ? <CircularProgress size={18} color="inherit" /> : <DownloadIcon />}
              onClick={handleGeneratePhaseSheet}
              disabled={!generateStartDate || !generateEndDate || generating}
            >
              {generating ? 'Generating...' : 'Generate & Download'}
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Filters and Data Display */}
      {data && (
        <>
          <Grid container spacing={3}>
            {/* Filters Sidebar */}
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Filters
                  </Typography>

                  <FormControl fullWidth sx={{ mb: 2 }}>
                    <InputLabel>Select Youth</InputLabel>
                    <Select
                      value={selectedYouth}
                      onChange={(e) => setSelectedYouth(e.target.value)}
                      label="Select Youth"
                    >
                      {data.youth_names.map((name) => (
                        <MenuItem key={name} value={name}>
                          {name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl fullWidth sx={{ mb: 2 }}>
                    <InputLabel>Compare With</InputLabel>
                    <Select
                      multiple
                      value={compareYouth}
                      onChange={(e) => setCompareYouth(e.target.value as string[])}
                      label="Compare With"
                      renderValue={(selected) => selected.join(', ')}
                    >
                      {data.youth_names
                        .filter((name) => name !== selectedYouth)
                        .map((name) => (
                          <MenuItem key={name} value={name}>
                            <Checkbox checked={compareYouth.includes(name)} size="small" />
                            {name}
                          </MenuItem>
                        ))}
                    </Select>
                  </FormControl>

                  <Typography variant="subtitle2" gutterBottom>
                    Security Type
                  </Typography>
                  <FormGroup>
                    {data.security_types.map((type) => (
                      <FormControlLabel
                        key={type}
                        control={
                          <Checkbox
                            checked={selectedSecurityTypes.includes(type)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedSecurityTypes([...selectedSecurityTypes, type])
                              } else {
                                setSelectedSecurityTypes(
                                  selectedSecurityTypes.filter((t) => t !== type)
                                )
                              }
                            }}
                          />
                        }
                        label={type}
                      />
                    ))}
                  </FormGroup>

                  <Divider sx={{ my: 2 }} />

                  <Typography variant="subtitle2" gutterBottom>
                    Date Range (Phase Weeks)
                  </Typography>
                  
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <TextField
                      label="Start Date (Monday)"
                      type="date"
                      size="small"
                      fullWidth
                      value={startDate}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setStartDate(e.target.value)}
                      InputLabelProps={{ shrink: true }}
                      helperText="Phase week start"
                    />
                    
                    <TextField
                      label="End Date (Sunday)"
                      type="date"
                      size="small"
                      fullWidth
                      value={endDate}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEndDate(e.target.value)}
                      InputLabelProps={{ shrink: true }}
                      helperText="Phase week end"
                    />
                  </Box>

                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 2 }}>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => setLastNWeeks(4)}
                      fullWidth
                    >
                      Last 4 Weeks
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => setLastNWeeks(8)}
                      fullWidth
                    >
                      Last 8 Weeks
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => setLastNWeeks(12)}
                      fullWidth
                    >
                      Last 12 Weeks
                    </Button>
                    {(startDate || endDate) && (
                      <Button
                        size="small"
                        variant="text"
                        onClick={clearDateFilters}
                        fullWidth
                      >
                        Clear Dates
                      </Button>
                    )}
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Typography variant="subtitle2" gutterBottom>
                    View Mode
                  </Typography>
                  <Tabs
                    value={viewMode}
                    onChange={(_, newValue) => setViewMode(newValue)}
                    orientation="vertical"
                  >
                    <Tab label="Weekly Points" value="weekly" />
                    <Tab label="Running Totals" value="running" />
                    <Tab label="Phase Progression" value="phase" />
                  </Tabs>

                  <Divider sx={{ my: 2 }} />

                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={showTable}
                        onChange={(e) => setShowTable(e.target.checked)}
                      />
                    }
                    label="Show raw table"
                  />

                  <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<RefreshIcon />}
                    onClick={() => refetch()}
                    sx={{ mt: 2 }}
                    disabled={loading}
                  >
                    Refresh Data
                  </Button>

                  <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<DownloadIcon />}
                    onClick={handleExport}
                    sx={{ mt: 2 }}
                    disabled={loading || !data || data.records.length === 0}
                  >
                    Export Excel
                  </Button>
                </CardContent>
              </Card>
            </Grid>

            {/* Main Content */}
            <Grid item xs={12} md={9}>
              {selectedYouth && (
                <>
                  {/* Active Filters Display */}
                  {(startDate || endDate) && (
                    <Alert severity="info" sx={{ mb: 2 }}>
                      <Typography variant="body2">
                        <strong>Date Filter Active:</strong>{' '}
                        {startDate && endDate
                          ? `${formatDateString(startDate)} to ${formatDateString(endDate)}`
                          : startDate
                          ? `From ${formatDateString(startDate)}`
                          : `Until ${formatDateString(endDate)}`}
                      </Typography>
                    </Alert>
                  )}
                  
                  {/* Summary Metrics */}
                  <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid item xs={12} md={4}>
                      <Card>
                        <CardContent>
                          <Typography variant="subtitle2" color="text.secondary">
                            Weeks Loaded
                          </Typography>
                          <Typography variant="h4">
                            {metrics?.weeks || 0}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <Card>
                        <CardContent>
                          <Typography variant="subtitle2" color="text.secondary">
                            Total Points Lost
                          </Typography>
                          <Typography variant="h4" color="error.main">
                            {metrics?.totalLost || 0}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  </Grid>

                  {/* Chart */}
                  {chartData && (
                    <Card sx={{ mb: 3 }}>
                      <CardContent>
                        <Line options={chartOptions} data={chartData} />
                      </CardContent>
                    </Card>
                  )}

                  {/* Delete Week Data Section */}
                  <Card sx={{ mb: 3, bgcolor: '#f8f9fa', border: '1px solid #dee2e6' }}>
                    <CardContent>
                      <Typography variant="h6" gutterBottom color="error">
                        Delete Week Data
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Click on a week to delete all records from that week (affects all youth):
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        {getUniqueWeeks().map(weekDate => (
                          <Button
                            key={weekDate}
                            variant="outlined"
                            color="error"
                            size="small"
                            startIcon={<DeleteIcon />}
                            onClick={() => handleDeleteWeek(weekDate)}
                          >
                            Week of {formatDateString(weekDate)}
                          </Button>
                        ))}
                      </Box>
                    </CardContent>
                  </Card>

                  {/* Timeline Table */}
                  <Card sx={{ mb: 3 }}>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Timeline (Phase / Red Date)
                      </Typography>
                      <TableContainer component={Paper}>
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell>Week Start</TableCell>
                              <TableCell>Week End</TableCell>
                              <TableCell>Security Type</TableCell>
                              <TableCell>Phase</TableCell>
                              <TableCell>Date off Red</TableCell>
                              <TableCell align="right">Points Lost</TableCell>
                              <TableCell align="right">Percent %</TableCell>
                              <TableCell align="center">Actions</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {getFilteredRecords().map((record, index) => (
                              <TableRow key={index}>
                                <TableCell>
                                  {formatDateString(record.week_start)}
                                </TableCell>
                                <TableCell>
                                  {formatDateString(record.week_end)}
                                </TableCell>
                                <TableCell>{record.security_type}</TableCell>
                                <TableCell>{record.phase || '-'}</TableCell>
                                <TableCell>
                                  {formatDateString(record.date_off_red)}
                                </TableCell>
                                <TableCell align="right">{record.points_lost}</TableCell>
                                <TableCell align="right">{record.percent}%</TableCell>
                                <TableCell align="center">
                                  <Button
                                    size="small"
                                    color="error"
                                    startIcon={<DeleteIcon />}
                                    onClick={() => handleDeleteWeek(record.week_start)}
                                    title="Delete all records for this week"
                                  >
                                    Delete Week
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </CardContent>
                  </Card>

                  {/* Raw Data Table */}
                  {showTable && (
                    <Card>
                      <CardContent>
                        <Typography variant="h6" gutterBottom>
                          Raw Data
                        </Typography>
                        <TableContainer component={Paper}>
                          <Table size="small">
                            <TableHead>
                              <TableRow>
                                <TableCell>Youth</TableCell>
                                <TableCell>Security Type</TableCell>
                                <TableCell>Week Start</TableCell>
                                <TableCell align="right">Lost</TableCell>
                                <TableCell align="right">Possible</TableCell>
                                <TableCell align="right">Percent</TableCell>
                                <TableCell align="right">Running Lost</TableCell>
                                <TableCell>Source File</TableCell>
                                <TableCell align="center">Actions</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {getFilteredRecords().map((record, index) => (
                                <TableRow key={index}>
                                  <TableCell>{record.youth_name}</TableCell>
                                  <TableCell>{record.security_type}</TableCell>
                                  <TableCell>
                                    {formatDateString(record.week_start)}
                                  </TableCell>
                                  <TableCell align="right">{record.points_lost}</TableCell>
                                  <TableCell align="right">{record.points_possible}</TableCell>
                                  <TableCell align="right">{record.percent}%</TableCell>
                                  <TableCell align="right">{Math.round(record.running_lost)}</TableCell>
                                  <TableCell>{record.source_file}</TableCell>
                                  <TableCell align="center">
                                    <Button
                                      size="small"
                                      color="error"
                                      startIcon={<DeleteIcon />}
                                      onClick={() => handleDeleteWeek(record.week_start)}
                                      title="Delete all records for this week"
                                    >
                                      Delete Week
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      </CardContent>
                    </Card>
                  )}
                </>
              )}

              {!selectedYouth && (
                <Alert severity="info">
                  Select a youth from the filters to view their timeline
                </Alert>
              )}
            </Grid>
          </Grid>
        </>
      )}

      {!data && !loading && !queryLoading && (
        <Alert severity="info">
          Upload Phase Sheet Excel files to begin. Files should contain "Staff Secure" or "Hardware Secure" tabs with the expected columns.
        </Alert>
      )}
    </Box>

    <ConfirmDialog
      open={confirmClearAll}
      title="Delete All Data"
      message="Are you sure you want to delete all phase timeline data? This cannot be undone."
      confirmLabel="Delete All"
      onConfirm={handleConfirmClearData}
      onCancel={() => setConfirmClearAll(false)}
    />

    <ConfirmDialog
      open={confirmDeleteWeek !== null}
      title="Delete Week Data"
      message={confirmDeleteWeek ? `Are you sure you want to delete all records for the week of ${formatDateString(confirmDeleteWeek)}? This will delete records for ALL youth during this week and cannot be undone.` : ''}
      confirmLabel="Delete Week"
      onConfirm={handleConfirmDeleteWeek}
      onCancel={() => setConfirmDeleteWeek(null)}
    />
    </>
  )
}

export default PhaseTimeline
