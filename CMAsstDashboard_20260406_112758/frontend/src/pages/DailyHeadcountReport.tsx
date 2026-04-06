import React, { useState, useContext } from 'react'
import { useTheme } from '@mui/material/styles'
import {
  Box,
  Typography,
  Button,
  Card,
  TextField,
  Alert,
  CircularProgress,
  Tooltip,
} from '@mui/material'
import {
  PictureAsPdf as PdfIcon,
  OpenInNew as OpenInNewIcon,
} from '@mui/icons-material'
import { apiClient } from '../services/api'
import { downloadBlob } from '../utils/downloadBlob'
import { getErrorMessage } from '../utils/errorHandler'
import { AuthContext } from '../context/AuthContext'

const JSREPORT_STUDIO_URL = 'http://localhost:5488'

const DailyHeadcountReport: React.FC = () => {
  const theme = useTheme()
  const authContext = useContext(AuthContext)
  const user = authContext?.user || { email: 'guest@demo.com', role: 'guest' }
  const isAdmin = user?.role === 'admin'

  // Default to today
  const today = new Date().toISOString().split('T')[0]
  const [date, setDate] = useState(today)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleGeneratePDF = async () => {
    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const response = await apiClient.get('/reports/daily-headcount/pdf', {
        params: { date },
        responseType: 'blob',
      })

      downloadBlob(response.data as BlobPart, `daily_headcount_${date}.pdf`)
      setSuccess('Daily headcount report generated successfully')
    } catch (err: unknown) {
      console.error('PDF generation error:', err)
      setError(getErrorMessage(err, 'Error generating headcount report'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 600, mb: 4 }}>
        Daily Headcount Report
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
          Generate Headcount Report
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Counts all active youth by dorm and pod for a given date.
          The report is rendered by JsReport using a customizable HTML template.
        </Typography>

        <Box
          sx={{
            bgcolor:
              theme.palette.mode === 'dark'
                ? 'rgba(25, 118, 210, 0.12)'
                : 'rgba(25, 118, 210, 0.08)',
            p: 2,
            borderRadius: 1,
            mb: 3,
            border: `1px solid ${
              theme.palette.mode === 'dark'
                ? 'rgba(144, 202, 249, 0.3)'
                : theme.palette.primary.light
            }`,
          }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
            Report Details:
          </Typography>
          <Typography variant="body2" component="div">
            • Includes all active youth with room assignments<br />
            • Organized by Dorm → Pod with youth tables<br />
            • Shows youth name and room number<br />
            • Pod and dorm subtotals with grand total<br />
            • <strong>Powered by JsReport</strong> — template is editable via
            Studio
          </Typography>
        </Box>

        <TextField
          label="Report Date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          sx={{ mb: 3, width: 300 }}
          InputLabelProps={{ shrink: true }}
        />

        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={
              loading ? <CircularProgress size={20} color="inherit" /> : <PdfIcon />
            }
            onClick={handleGeneratePDF}
            disabled={loading}
            size="large"
          >
            {loading ? 'Generating...' : 'Generate PDF'}
          </Button>

          {isAdmin && (
            <Tooltip title="Open JsReport Studio to customize the report template">
              <Button
                variant="outlined"
                startIcon={<OpenInNewIcon />}
                onClick={() => window.open(JSREPORT_STUDIO_URL, '_blank')}
                size="large"
              >
                Customize Layout
              </Button>
            </Tooltip>
          )}
        </Box>
      </Card>

      <Card
        sx={{
          p: 3,
          bgcolor: (t) =>
            t.palette.mode === 'dark'
              ? 'rgba(255,255,255,0.05)'
              : 'rgba(0,0,0,0.02)',
        }}
      >
        <Typography variant="h6" gutterBottom>
          About This Report
        </Typography>
        <Typography variant="body2">
          This report is a <strong>JsReport demo</strong>. Unlike the other reports
          that use server-side ReportLab (Python), this one renders HTML/CSS via
          JsReport&apos;s chrome-pdf engine.
        </Typography>
        <Typography variant="body2" sx={{ mt: 1 }}>
          <strong>For admins:</strong> Click &quot;Customize Layout&quot; to open
          JsReport Studio where you can visually edit the report template — change
          colors, fonts, layout, add logos, footers, etc. — without writing Python
          code.
        </Typography>
        <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
          JsReport must be running on port 5488. Start it with:{' '}
          <code>cd jsreport &amp;&amp; node server.js</code>
        </Typography>
      </Card>
    </Box>
  )
}

export default DailyHeadcountReport
