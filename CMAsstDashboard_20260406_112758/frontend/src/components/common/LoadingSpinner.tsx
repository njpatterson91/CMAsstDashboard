import React from 'react'
import { Box, CircularProgress, Typography } from '@mui/material'

interface LoadingSpinnerProps {
  /** Message to display below the spinner */
  message?: string
  /** Minimum height of the container (default: 400px) */
  minHeight?: number | string
  /** Size of the spinner (default: 40) */
  size?: number
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  message,
  minHeight = 400,
  size = 40,
}) => (
  <Box
    display="flex"
    flexDirection="column"
    justifyContent="center"
    alignItems="center"
    minHeight={minHeight}
  >
    <CircularProgress size={size} />
    {message && (
      <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
        {message}
      </Typography>
    )}
  </Box>
)

export default LoadingSpinner
