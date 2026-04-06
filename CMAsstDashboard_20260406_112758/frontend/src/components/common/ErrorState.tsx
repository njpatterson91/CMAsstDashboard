import React from 'react'
import { Box, Typography } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'

interface ErrorStateProps {
  message?: string
}

/** Full-area centered error display. Use for query-level errors. */
const ErrorState: React.FC<ErrorStateProps> = ({
  message = 'Something went wrong.',
}) => (
  <Box
    sx={{
      py: 6,
      textAlign: 'center',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 1,
    }}
  >
    <ErrorOutlineIcon color="error" sx={{ fontSize: 48 }} />
    <Typography color="error">{message}</Typography>
  </Box>
)

export default ErrorState
