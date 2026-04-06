import React from 'react'
import { Box, Typography } from '@mui/material'
import InboxIcon from '@mui/icons-material/Inbox'

interface EmptyStateProps {
  message?: string
  icon?: React.ReactNode
}

/** Centered empty-state placeholder with optional icon. */
const EmptyState: React.FC<EmptyStateProps> = ({
  message = 'No data found.',
  icon,
}) => (
  <Box sx={{ py: 6, textAlign: 'center' }}>
    {icon ?? <InboxIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />}
    <Typography color="textSecondary">{message}</Typography>
  </Box>
)

export default EmptyState
