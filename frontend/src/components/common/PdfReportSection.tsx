import React, { useState, useEffect } from 'react'
import { useTheme } from '@mui/material/styles'
import {
  Box,
  Typography,
  Button,
  Card,
  TextField,
  Grid,
  CircularProgress,
} from '@mui/material'
import { PictureAsPdf as PdfIcon } from '@mui/icons-material'
import { apiClient } from '../../services/api'
import { downloadBlob } from '../../utils/downloadBlob'
import { getErrorMessage } from '../../utils/errorHandler'
import StatusAlerts from './StatusAlerts'

type DefaultDateRange = 'current-week' | 'last-30-days' | 'none'

interface PdfReportSectionProps {
  /** API path for the blob endpoint, e.g. "/reports/commissary/pdf" */
  endpoint: string
  /** Filename template — receives (startDate, endDate) */
  filenameTemplate: (start: string, end: string) => string
  /** Card heading */
  heading: string
  /** Optional descriptive paragraph */
  description?: string
  /** Optional info-box content (Report Logic block) */
  infoBox?: React.ReactNode
  /** Which default date range to initialize (default: 'current-week') */
  defaultRange?: DefaultDateRange
  /** Success message override */
  successMessage?: string
}

/**
 * A single date-range → PDF download section.
 * Handles loading, error, success, date validation, and blob download.
 */
const PdfReportSection: React.FC<PdfReportSectionProps> = ({
  endpoint,
  filenameTemplate,
  heading,
  description,
  infoBox,
  defaultRange = 'current-week',
  successMessage = 'Report generated successfully',
}) => {
  const theme = useTheme()
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    if (startDate || endDate) return
    if (defaultRange === 'current-week') {
      const today = new Date()
      const day = today.getDay()
      const monday = new Date(today)
      monday.setDate(today.getDate() - (day === 0 ? 6 : day - 1))
      const sunday = new Date(monday)
      sunday.setDate(monday.getDate() + 6)
      setStartDate(monday.toISOString().split('T')[0])
      setEndDate(sunday.toISOString().split('T')[0])
    } else if (defaultRange === 'last-30-days') {
      const end = new Date()
      const start = new Date()
      start.setDate(start.getDate() - 30)
      setStartDate(start.toISOString().split('T')[0])
      setEndDate(end.toISOString().split('T')[0])
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleGenerate = async () => {
    if (!startDate || !endDate) {
      setError('Please select both start and end dates')
      return
    }
    if (new Date(startDate) > new Date(endDate)) {
      setError('Start date must be before end date')
      return
    }
    setLoading(true)
    setError(null)
    setSuccess(null)
    try {
      const response = await apiClient.get(endpoint, {
        params: { start_date: startDate, end_date: endDate },
        responseType: 'blob',
      })
      downloadBlob(response.data as BlobPart, filenameTemplate(startDate, endDate))
      setSuccess(successMessage)
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Error generating report'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <StatusAlerts
        error={error}
        success={success}
        onClearError={() => setError(null)}
        onClearSuccess={() => setSuccess(null)}
      />

      <Card sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom sx={{ mb: 3 }}>
          {heading}
        </Typography>

        {description && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {description}
          </Typography>
        )}

        {infoBox && (
          <Box
            sx={{
              bgcolor:
                theme.palette.mode === 'dark'
                  ? 'rgba(25, 118, 210, 0.12)'
                  : 'rgba(25, 118, 210, 0.08)',
              p: 2,
              borderRadius: 1,
              mb: 3,
              border: `1px solid ${theme.palette.primary.main}`,
              borderColor:
                theme.palette.mode === 'dark'
                  ? 'rgba(144, 202, 249, 0.3)'
                  : theme.palette.primary.light,
            }}
          >
            {infoBox}
          </Box>
        )}

        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <TextField
              label="Start Date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              label="End Date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
        </Grid>

        <Box sx={{ mt: 3 }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <PdfIcon />}
            onClick={handleGenerate}
            disabled={loading}
            size="large"
          >
            {loading ? 'Generating...' : 'Generate PDF Report'}
          </Button>
        </Box>
      </Card>
    </>
  )
}

export { PdfReportSection }
export type { PdfReportSectionProps }
