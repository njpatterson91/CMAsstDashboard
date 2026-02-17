import { useState } from 'react'
import {
  Container,
  Card,
  CardContent,
  Button,
  Box,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
} from '@mui/material'
import WarningIcon from '@mui/icons-material/Warning'

const AdminPanel = () => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [openDialog, setOpenDialog] = useState(false)

  const handleResetDatabase = async () => {
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch('http://localhost:8000/api/admin/reset-database', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess(data.message)
        setOpenDialog(false)
      } else {
        setError(data.message || 'Failed to reset database')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset database')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 600, mb: 2 }}>
          Admin Panel
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Manage system configuration and database
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <WarningIcon sx={{ color: 'warning.main', fontSize: 32 }} />
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Database Management
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Reset and regenerate the database with seed data
              </Typography>
            </Box>
          </Box>

          <Box sx={{ mt: 3, p: 2, backgroundColor: 'background.default', borderRadius: 1 }}>
            <Typography variant="body2" sx={{ mb: 2 }}>
              <strong>Warning:</strong> This action will:
            </Typography>
            <ul style={{ marginTop: 8 }}>
              <li>
                <Typography variant="body2">Drop all existing tables</Typography>
              </li>
              <li>
                <Typography variant="body2">Recreate database schema</Typography>
              </li>
              <li>
                <Typography variant="body2">Populate with seed data (10 youth, 5 staff, 3 contractors, 3 JSWs)</Typography>
              </li>
              <li>
                <Typography variant="body2">
                  <strong>Delete all existing data</strong>
                </Typography>
              </li>
            </ul>
          </Box>

          <Box sx={{ mt: 3 }}>
            <Button
              variant="contained"
              color="error"
              onClick={() => setOpenDialog(true)}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : undefined}
            >
              {loading ? 'Resetting...' : 'Reset Database & Seed Data'}
            </Button>
          </Box>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
            System Information
          </Typography>
          <Box sx={{ mt: 2 }}>
            <Typography variant="body2">
              <strong>API Endpoint:</strong> http://localhost:8000/api
            </Typography>
            <Typography variant="body2">
              <strong>Database:</strong> SQLite (cm_dashboard.db)
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <WarningIcon sx={{ color: 'error.main' }} />
          Confirm Database Reset
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Alert severity="error" sx={{ mb: 2 }}>
            This action cannot be undone! All data will be permanently deleted.
          </Alert>
          <Typography variant="body2">
            Are you sure you want to reset the database and regenerate it with seed data?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleResetDatabase} disabled={loading}>
            {loading ? <CircularProgress size={20} /> : 'Reset Database'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}

export default AdminPanel
