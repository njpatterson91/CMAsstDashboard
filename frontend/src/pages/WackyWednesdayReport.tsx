import React from 'react'
import { Box, Typography, Card } from '@mui/material'
import { PdfReportSection } from '../components/common'

const WackyWednesdayReport: React.FC = () => (
  <Box>
    <Typography variant="h4" component="h1" sx={{ fontWeight: 600, mb: 4 }}>
      Wacky Wednesday Report
    </Typography>

    <PdfReportSection
      endpoint="/reports/wacky-wednesday/pdf"
      filenameTemplate={(s, e) => `wacky_wednesday_report_${s}_to_${e}.pdf`}
      heading="Generate Wacky Wednesday Report"
      description="This report lists all youth eligible for Wacky Wednesday — those with zero non-dropped writeups during the selected date range."
      defaultRange="current-week"
      successMessage="Wacky Wednesday report generated successfully"
      infoBox={
        <>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Report Logic:</Typography>
          <Typography variant="body2" component="div">
            • Only active youth (not dismissed) are included<br />
            • Youth on Red level are excluded from the report<br />
            • Only youth with active room assignments are included<br />
            • Dropped writeups do not count against eligibility<br />
            • <strong>Only youth with 0 non-dropped writeups</strong> appear on the report<br />
            • Organized by Dorm (Alpha, Bravo, Charlie 1, Delta)<br />
            • Includes room number and pod for each youth
          </Typography>
        </>
      }
    />

    <Card sx={{ p: 3, bgcolor: (t) => t.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)' }}>
      <Typography variant="h6" gutterBottom>How It Works</Typography>
      <Typography variant="body2">
        If a youth has 0 writeups during the selected period, they appear on the report.
      </Typography>
      <Typography variant="body2" sx={{ mt: 1, ml: 2 }}>
        • Youth with a dropped writeup still qualifies (dropped writeups don't count)
      </Typography>
      <Typography variant="body2" sx={{ mt: 1, ml: 2 }}>
        • Youth with any non-dropped writeup is excluded from the report
      </Typography>
    </Card>
  </Box>
)

export default WackyWednesdayReport
