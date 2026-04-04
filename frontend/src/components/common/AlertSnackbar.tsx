import React from 'react'
import { Snackbar, Alert, AlertColor } from '@mui/material'

interface AlertSnackbarProps {
  open: boolean
  message: string
  severity?: AlertColor
  onClose: () => void
  /** Auto-hide duration in ms (default: 6000, set null to disable) */
  autoHideDuration?: number | null
}

const AlertSnackbar: React.FC<AlertSnackbarProps> = ({
  open,
  message,
  severity = 'success',
  onClose,
  autoHideDuration = 6000,
}) => (
  <Snackbar
    open={open}
    autoHideDuration={autoHideDuration}
    onClose={onClose}
    anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
  >
    <Alert onClose={onClose} severity={severity} variant="filled" sx={{ width: '100%' }}>
      {message}
    </Alert>
  </Snackbar>
)

export default AlertSnackbar
