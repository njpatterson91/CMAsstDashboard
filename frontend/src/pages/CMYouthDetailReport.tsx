import React from 'react'
import { Box, Typography, Card } from '@mui/material'
import { PdfReportSection } from '../components/common'

const CMYouthDetailReport: React.FC = () => (
  <Box>
    <Typography variant="h4" component="h1" sx={{ fontWeight: 600, mb: 4 }}>
      Case Manager Youth Detail Report
    </Typography>

    <PdfReportSection
      endpoint="/reports/cm-youth-detail/pdf"
      filenameTemplate={(s, e) => `cm_youth_detail_report_${s}_to_${e}.pdf`}
      heading="Report Parameters"
      description="Generate a comprehensive report for each case manager showing all their assigned youth with writeup details, visitation history, and recent phase records."
      defaultRange="last-30-days"
      successMessage="CM Youth Detail report generated successfully"
    />

    <Card sx={{ p: 3, bgcolor: 'info.light', color: 'info.contrastText' }}>
      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>Report Structure</Typography>
      <Typography variant="body2" component="div">
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <li><strong>Grouped by Case Manager:</strong> Each case manager starts on a new page</li>
          <li><strong>For Each Youth:</strong></li>
          <ul style={{ paddingLeft: 20 }}>
            <li><strong>Writeups:</strong> Full detail — date/time, location, offense, description, youth statement, staff notes, status, and board outcome</li>
            <li><strong>Visitations:</strong> Visit date, visitor name, and relation to youth</li>
            <li><strong>Phase Records:</strong> Last 4 weeks — phase level, points received/possible/lost, and percentage</li>
          </ul>
          <li><strong>Date Range:</strong> Applies to writeups and visitations. Phase records always show the most recent 4 regardless of date range.</li>
          <li><strong>Sorting:</strong> Case managers alphabetically, youth alphabetically within each CM, writeups by date (newest first)</li>
          <li><strong>Unassigned:</strong> Youth without a case manager appear at the end</li>
        </ul>
      </Typography>
    </Card>
  </Box>
)

export default CMYouthDetailReport
