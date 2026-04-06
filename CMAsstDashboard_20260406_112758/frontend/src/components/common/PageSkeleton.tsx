import React from 'react'
import { Box, Skeleton, Paper } from '@mui/material'

/** Skeleton for a data table view (header + rows) */
export const TableSkeleton: React.FC<{ rows?: number; columns?: number }> = ({
  rows = 8,
  columns = 5,
}) => (
  <Paper sx={{ p: 2 }}>
    {/* Header row */}
    <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
      {Array.from({ length: columns }).map((_, i) => (
        <Skeleton key={i} variant="text" width={`${100 / columns}%`} height={32} />
      ))}
    </Box>
    {/* Data rows */}
    {Array.from({ length: rows }).map((_, r) => (
      <Box key={r} sx={{ display: 'flex', gap: 2, mb: 1 }}>
        {Array.from({ length: columns }).map((_, c) => (
          <Skeleton key={c} variant="text" width={`${100 / columns}%`} height={24} />
        ))}
      </Box>
    ))}
  </Paper>
)

/** Skeleton for a form view (labels + inputs) */
export const FormSkeleton: React.FC<{ fields?: number }> = ({ fields = 6 }) => (
  <Paper sx={{ p: 3 }}>
    <Skeleton variant="text" width={200} height={36} sx={{ mb: 3 }} />
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      {Array.from({ length: fields }).map((_, i) => (
        <Box key={i}>
          <Skeleton variant="text" width={120} height={20} sx={{ mb: 0.5 }} />
          <Skeleton variant="rectangular" height={40} sx={{ borderRadius: 1 }} />
        </Box>
      ))}
    </Box>
  </Paper>
)

/** Skeleton for a card grid view */
export const CardGridSkeleton: React.FC<{ cards?: number }> = ({ cards = 6 }) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 2 }}>
    {Array.from({ length: cards }).map((_, i) => (
      <Paper key={i} sx={{ p: 2 }}>
        <Skeleton variant="text" width="60%" height={28} sx={{ mb: 1 }} />
        <Skeleton variant="text" width="90%" height={18} />
        <Skeleton variant="text" width="75%" height={18} />
        <Box sx={{ display: 'flex', gap: 1, mt: 1.5 }}>
          <Skeleton variant="rounded" width={60} height={24} />
          <Skeleton variant="rounded" width={60} height={24} />
        </Box>
      </Paper>
    ))}
  </Box>
)

/** General page skeleton with optional title bar */
export const PageSkeleton: React.FC<{
  variant?: 'table' | 'form' | 'cards'
  showHeader?: boolean
}> = ({ variant = 'table', showHeader = true }) => (
  <Box sx={{ p: 3 }}>
    {showHeader && (
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Skeleton variant="text" width={180} height={40} />
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Skeleton variant="rounded" width={100} height={36} />
          <Skeleton variant="rounded" width={100} height={36} />
        </Box>
      </Box>
    )}
    {variant === 'table' && <TableSkeleton />}
    {variant === 'form' && <FormSkeleton />}
    {variant === 'cards' && <CardGridSkeleton />}
  </Box>
)
