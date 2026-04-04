import React, { useState } from 'react'
import { Box, Typography, Button, Card, CardContent, Alert, CircularProgress } from '@mui/material'
import { Download as DownloadIcon } from '@mui/icons-material'
import { apiClient } from '../services/api'
import { downloadBlob } from '../utils/downloadBlob'

const YouthRosterReport: React.FC = () => {
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleDownload = async () => {
    setDownloading(true)
    setError('')
    setSuccess(false)
    try {
      const res = await apiClient.get<Blob>('/reports/youth-roster/excel', { responseType: 'blob' })
      const disposition = res.headers['content-disposition']
      const match = disposition?.match(/filename=(.+)/)
      downloadBlob(res.data as BlobPart, match?.[1] || 'youth_roster.xlsx')
      setSuccess(true)
    } catch {
      setError('Failed to download roster. Please try again.')
    }
    setDownloading(false)
  }

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>Youth Roster</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Download an Excel file with all active youth listed alphabetically (Last, First) — separated into sheets by security level.
      </Typography>

      <Card sx={{ maxWidth: 500 }}>
        <CardContent>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>Excel Roster</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Sheets: <strong>Staff Secure</strong> &amp; <strong>Hardware Secure</strong>
          </Typography>

          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {success && <Alert severity="success" sx={{ mb: 2 }}>Roster downloaded successfully!</Alert>}

          <Button
            variant="contained"
            startIcon={downloading ? <CircularProgress size={18} color="inherit" /> : <DownloadIcon />}
            onClick={handleDownload}
            disabled={downloading}
            fullWidth
          >
            {downloading ? 'Downloading…' : 'Download Roster (.xlsx)'}
          </Button>
        </CardContent>
      </Card>
    </Box>
  )
}

export default YouthRosterReport
