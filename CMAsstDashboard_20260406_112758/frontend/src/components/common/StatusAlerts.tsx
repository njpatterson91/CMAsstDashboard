import React from 'react'
import { Alert } from '@mui/material'

interface StatusAlertsProps {
  error?: string | null
  success?: string | null
  onClearError?: () => void
  onClearSuccess?: () => void
}

/** Renders error and/or success Alert banners, auto-hidden when null/empty. */
const StatusAlerts: React.FC<StatusAlertsProps> = ({
  error,
  success,
  onClearError,
  onClearSuccess,
}) => (
  <>
    {error && (
      <Alert severity="error" sx={{ mb: 2 }} onClose={onClearError}>
        {error}
      </Alert>
    )}
    {success && (
      <Alert severity="success" sx={{ mb: 2 }} onClose={onClearSuccess}>
        {success}
      </Alert>
    )}
  </>
)

export default StatusAlerts
