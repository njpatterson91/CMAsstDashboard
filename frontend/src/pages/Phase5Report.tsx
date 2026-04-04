import React, { useState } from 'react'
import { useTheme } from '@mui/material/styles'
import {
  Box,
  Typography,
  Button,
  Card,
  Alert,
  CircularProgress,
} from '@mui/material'
import { PictureAsPdf as PdfIcon } from '@mui/icons-material'
import { apiClient } from '../services/api'
import { downloadBlob } from '../utils/downloadBlob'
import { getErrorMessage } from '../utils/errorHandler'

const Phase5Report: React.FC = () => {
  const theme = useTheme()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleGeneratePDF = async () => {
    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const response = await apiClient.get('/reports/phase5/pdf', {
        responseType: 'blob',
      })

      const today = new Date().toISOString().split('T')[0]
      downloadBlob(response.data as BlobPart, `phase5_by_dorm_${today}.pdf`)

      setSuccess('Phase 5 report generated successfully')
    } catch (err: unknown) {
      console.error('PDF generation error:', err)
      setError(getErrorMessage(err, 'Error generating Phase 5 report'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 600, mb: 4 }}>
        Phase 5 Youth by Dorm
      </Typography>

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

      <Card sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom sx={{ mb: 3 }}>
          Generate Phase 5 Report
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          This report lists all youth currently on Phase 5, organized by dorm and pod.
          It uses each youth&apos;s most recent phase sheet data and their current room assignment.
        </Typography>

        <Box
          sx={{
            bgcolor:
              theme.palette.mode === 'dark'
                ? 'rgba(156, 39, 176, 0.12)'
                : 'rgba(156, 39, 176, 0.08)',
            p: 2,
            borderRadius: 1,
            mb: 3,
            border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(206, 147, 216, 0.3)' : '#ce93d8'}`,
          }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
            Report Criteria:
          </Typography>
          <Typography variant="body2" component="div">
            &bull; Only active youth (not dismissed) are included<br />
            &bull; Youth must have an active room assignment<br />
            &bull; Youth must have phase sheet data uploaded<br />
            &bull; Only youth whose latest phase record is <strong>Phase 5</strong> are shown<br />
            &bull; Separated into Hardware Secure and Staff Secure sections<br />
            &bull; Includes name, phase, week of phase, room number, and location
          </Typography>
        </Box>

        <Box>
          <Button
            variant="contained"
            color="primary"
            startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <PdfIcon />}
            onClick={handleGeneratePDF}
            disabled={loading}
            size="large"
          >
            {loading ? 'Generating...' : 'Generate PDF Report'}
          </Button>
        </Box>
      </Card>
    </Box>
  )
}

export default Phase5Report
