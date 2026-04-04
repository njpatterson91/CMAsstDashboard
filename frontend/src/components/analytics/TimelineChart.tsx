import React from 'react'
import { Card, Typography, Box } from '@mui/material'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'

interface TimelineChartProps {
  data: Array<{ month: string; count: number }>
  color?: string
}

export const TimelineChart: React.FC<TimelineChartProps> = ({ data, color = '#8884d8' }) => {
  return (
    <Card sx={{ p: 3 }}>
      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
        Writeups Over Time
      </Typography>
      <Box sx={{ width: '100%', height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="count" fill={color} name="Writeups" />
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Card>
  )
}
