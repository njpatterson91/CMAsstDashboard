import React from 'react'
import { Box, Typography, Card } from '@mui/material'
import { PdfReportSection } from '../components/common'

const CommissaryReport: React.FC = () => (
  <Box>
    <Typography variant="h4" component="h1" sx={{ fontWeight: 600, mb: 4 }}>
      Commissary Report
    </Typography>

    <PdfReportSection
      endpoint="/reports/commissary/pdf"
      filenameTemplate={(s, e) => `commissary_report_${s}_to_${e}.pdf`}
      heading="Generate Commissary Report"
      description="This report calculates commissary item eligibility for all youth based on their current phase and writeup count during the selected date range."
      defaultRange="current-week"
      successMessage="Commissary report generated successfully"
      infoBox={
        <>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Report Logic:</Typography>
          <Typography variant="body2" component="div">
            • Only active youth (not dismissed) are included<br />
            • Youth on Red level are excluded from the report<br />
            • Only youth with active room assignments are included<br />
            • Dropped writeups are not counted against commissary<br />
            • <strong>Commissary Items</strong> = Current Phase Number - Writeup Count (minimum 0)<br />
            • Youth with 0 commissary items are excluded from the report<br />
            • Organized by Dorm (Alpha, Bravo, Charlie, Delta) then Pod (1-4)<br />
            • Includes room number for each youth
          </Typography>
        </>
      }
    />

    <Card sx={{ p: 3, bgcolor: (t) => t.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)' }}>
      <Typography variant="h6" gutterBottom>Example</Typography>
      <Typography variant="body2">
        If a youth is on Phase 4 and has 3 writeups during the selected period:
      </Typography>
      <Typography variant="body2" sx={{ mt: 1, ml: 2 }}>
        • <strong>Commissary Items:</strong> 4 - 3 = 1 item
      </Typography>
      <Typography variant="body2" sx={{ mt: 2 }}>
        If a youth is on Phase 3 and has 0 writeups:
      </Typography>
      <Typography variant="body2" sx={{ mt: 1, ml: 2 }}>
        • <strong>Commissary Items:</strong> 3 - 0 = 3 items
      </Typography>
    </Card>
  </Box>
)

export default CommissaryReport
