import React from 'react'
import { Card, Typography, Box } from '@mui/material'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'

interface OffenseCategoryChartProps {
  data: Array<{ name: string; count: number }>
  color?: string
}

export const OffenseCategoryChart: React.FC<OffenseCategoryChartProps> = ({ data, color = '#82ca9d' }) => {
  return (
    <Card sx={{ p: 3 }}>
      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
        Top Offense Categories
      </Typography>
      <Box sx={{ width: '100%', height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis dataKey="name" type="category" width={150} />
            <Tooltip />
            <Bar dataKey="count" fill={color} />
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Card>
  )
}
