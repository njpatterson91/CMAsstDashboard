import React from 'react'
import { Box, Typography, Button } from '@mui/material'
import { SentimentDissatisfied as SadIcon } from '@mui/icons-material'
import { useOpenPage } from '../hooks/useOpenPage'

const NotFoundPage: React.FC = () => {
  const { navigateToPath } = useOpenPage()

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        textAlign: 'center',
        gap: 2,
      }}
    >
      <SadIcon sx={{ fontSize: 80, color: 'text.secondary' }} />
      <Typography variant="h3" component="h1">
        404
      </Typography>
      <Typography variant="h6" color="text.secondary">
        Page not found
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 400 }}>
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </Typography>
      <Button variant="contained" onClick={() => navigateToPath('/')} sx={{ mt: 2 }}>
        Back to Dashboard
      </Button>
    </Box>
  )
}

export default NotFoundPage
