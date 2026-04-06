import React from 'react'
import { Box, Typography, Card } from '@mui/material'
import { PdfReportSection } from '../components/common'

const WriteupReport: React.FC = () => (
  <Box>
    <Typography variant="h4" component="h1" sx={{ fontWeight: 600, mb: 4 }}>
      Writeup Report
    </Typography>

    <PdfReportSection
      endpoint="/writeups/export/pdf"
      filenameTemplate={(s, e) => `writeup_report_${s}_to_${e}.pdf`}
      heading="Report Parameters"
      description="Generate a comprehensive writeup report organized by security level (Hardware Secure / Staff Secure), then alphabetically by youth name, then by date and time."
      defaultRange="last-30-days"
      successMessage="PDF report generated successfully"
    />

    <Card sx={{ p: 3, mb: 6, bgcolor: 'info.light', color: 'info.contrastText' }}>
      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>Report Structure</Typography>
      <Typography variant="body2" component="div">
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <li><strong>Summary Statistics:</strong> Total writeups, breakdown by security level</li>
          <li><strong>Hardware Secure Section:</strong> All writeups for Hardware Secure youth</li>
          <li><strong>Staff Secure Section:</strong> All writeups for Staff Secure youth</li>
          <li><strong>Sorting:</strong> Within each section, sorted alphabetically by youth, then by date/time</li>
          <li><strong>Details:</strong> Incident date/time, location, offense, description, youth response, board outcome</li>
        </ul>
      </Typography>
    </Card>

    <Typography variant="h5" component="h2" sx={{ fontWeight: 600, mb: 2 }}>
      Case Manager Writeup Report
    </Typography>

    <PdfReportSection
      endpoint="/writeups/reports/case-manager/pdf"
      filenameTemplate={(s, e) => `case_manager_writeup_report_${s}_to_${e}.pdf`}
      heading="Case Manager Report Parameters"
      description="Generate a writeup report organized by case manager. Each case manager starts on a new page, showing all their assigned youth and their writeups for the selected date range."
      defaultRange="last-30-days"
      successMessage="Case Manager PDF report generated successfully"
    />

    <Card sx={{ p: 3, bgcolor: 'success.light', color: 'success.contrastText' }}>
      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>Case Manager Report Structure</Typography>
      <Typography variant="body2" component="div">
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <li><strong>Grouped by Case Manager:</strong> Each case manager gets their own section</li>
          <li><strong>Page Breaks:</strong> Each case manager starts on a new page</li>
          <li><strong>Youth Listings:</strong> All youth assigned to each case manager</li>
          <li><strong>Writeup Details:</strong> Every writeup for each youth during the date range</li>
          <li><strong>Sorting:</strong> Case managers alphabetically, youth alphabetically, writeups by date (newest first)</li>
          <li><strong>Includes:</strong> Incident date/time, location, offense category, description, and status</li>
        </ul>
      </Typography>
    </Card>
  </Box>
)

export default WriteupReport
