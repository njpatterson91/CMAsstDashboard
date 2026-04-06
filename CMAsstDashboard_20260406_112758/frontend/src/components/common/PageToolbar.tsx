import React from 'react'
import { Box, Typography } from '@mui/material'

interface PageToolbarProps {
  title: string
  /** Right-side action area (typically an "Add" button) */
  actions?: React.ReactNode
}

/** Title + action bar used at the top of CRUD pages, below the page heading. */
const PageToolbar: React.FC<PageToolbarProps> = ({ title, actions }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
    <Typography variant="h6">{title}</Typography>
    {actions && <Box sx={{ display: 'flex', gap: 1 }}>{actions}</Box>}
  </Box>
)

export default PageToolbar
