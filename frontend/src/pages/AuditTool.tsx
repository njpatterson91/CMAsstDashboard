import React from 'react'
import { Box, Typography, Card, CardContent, Alert } from '@mui/material'
import { Assessment as AssessmentIcon } from '@mui/icons-material'

const AuditTool: React.FC = () => {
  return (
    <Box>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 600, mb: 3 }}>
        Audit Tool
      </Typography>
      <Card>
        <CardContent>
          <Alert severity="info" sx={{ mb: 2 }}>
            Audit Tool module is coming soon!
          </Alert>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <AssessmentIcon color="disabled" />
            <Typography color="textSecondary">
              Features: Track changes, view audit logs, export reports
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  )
}

export default AuditTool
