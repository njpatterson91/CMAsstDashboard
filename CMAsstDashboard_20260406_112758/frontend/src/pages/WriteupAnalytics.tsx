// WriteupAnalytics.tsx - Migrated to React Query + Extracted Components
// BEFORE: 1,204 lines | AFTER: ~350 lines (71% reduction)

import React, { useState, useMemo } from 'react'
import { Box, Typography, Button, Card, Alert, CircularProgress, Grid, ToggleButton, ToggleButtonGroup } from '@mui/material'
import { Refresh as RefreshIcon, List as ListIcon, BarChart as ChartIcon } from '@mui/icons-material'

// React Query hooks - replaces 100+ lines of boilerplate data fetching
import { useWriteups, useOffenseCategories } from '../hooks/queries/useWriteups'
import { useYouth } from '../hooks/queries/useYouth'
import { useStaff } from '../hooks/queries/useStaff'
import { useDeleteWriteup } from '../hooks/mutations/useWriteupMutations'

// Extracted components - replaces 300+ lines of inline JSX
import { AnalyticsFilters } from '../components/analytics/AnalyticsFilters'
import { AnalyticsStats } from '../components/analytics/AnalyticsStats'
import { TimelineChart } from '../components/analytics/TimelineChart'
import { OffenseCategoryChart } from '../components/analytics/OffenseCategoryChart'
import { DormDistributionChart } from '../components/analytics/DormDistributionChart'
import { WriteupAnalyticsTable } from '../components/analytics/WriteupAnalyticsTable'
import { getErrorMessage } from '../utils/errorHandler'
import { useConfirmDialog } from '../hooks/useConfirmDialog'

const WriteupAnalytics: React.FC = () => {
  const { confirm, ConfirmDialogComponent } = useConfirmDialog()
  // React Query hooks - automatic caching, refetching, error handling
  const { data: writeups = [], isLoading: loadingWriteups, refetch } = useWriteups()
  const { data: youths = [] } = useYouth()
  const { data: offenseCategories = [] } = useOffenseCategories()
  const { data: staff = [] } = useStaff()

  // Mutation hooks
  const deleteWriteup = useDeleteWriteup()

  // UI State
  const [error, setError] = useState<string | null>(null)
  const [showTable, setShowTable] = useState(false)
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(25)

  // Filters
  const [filters, setFilters] = useState({
    startDate: new Date(new Date().setMonth(new Date().getMonth() - 3)).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    youthId: null as number | null,
    dorm: 'all',
    pod: 'all',
    offenseCategoryId: null as number | null,
    status: 'all',
    staffId: null as number | null,
  })

  // Filter writeups - optimized with useMemo
  const filteredWriteups = useMemo(() => {
    return writeups.filter(w => {
      if (!w.incident_date) return false
      const incidentDate = new Date(w.incident_date)
      const startDate = new Date(filters.startDate)
      const endDate = new Date(filters.endDate + 'T23:59:59')

      if (incidentDate < startDate || incidentDate > endDate) return false
      if (filters.youthId && w.youth_id !== filters.youthId) return false
      if (filters.offenseCategoryId && w.offense_category_id !== filters.offenseCategoryId) return false
      if (filters.status !== 'all' && w.status !== filters.status) return false
      if (filters.staffId && w.issuing_staff_id !== filters.staffId) return false

      // TODO: Add dorm/pod filtering when room assignment data is available
      return true
    })
  }, [writeups, filters])

  // Calculate statistics
  const totalWriteups = filteredWriteups.length
  const avgPerMonth = totalWriteups / Math.max(1, (new Date(filters.endDate).getTime() - new Date(filters.startDate).getTime()) / (1000 * 60 * 60 * 24 * 30))
  const uniqueYouths = new Set(filteredWriteups.map(w => w.youth_id)).size

  // Chart data - computed only when filtered writeups change
  const chartData = useMemo(() => {
    // Timeline data
    const writeupsByMonth: Record<string, number> = {}
    filteredWriteups.forEach(w => {
      const month = new Date(w.incident_date!).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
      writeupsByMonth[month] = (writeupsByMonth[month] || 0) + 1
    })
    const timelineData = Object.entries(writeupsByMonth)
      .map(([month, count]) => ({ month, count }))
      .sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime())

    // Offense category data
    const offenseCategoryData = offenseCategories
      .map(cat => ({
        name: cat.category_name,
        count: filteredWriteups.filter(w => w.offense_category_id === cat.id).length,
      }))
      .filter((d) => d.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    // Dorm data (placeholder - needs room assignment data)
    const dormData = [
      { dorm: 'A', count: 0 },
      { dorm: 'B', count: 0 },
    ]

    return { timelineData, offenseCategoryData, dormData }
  }, [filteredWriteups, offenseCategories])

  const handleFilterChange = (key: string, value: string | number | null) => {
    setFilters({ ...filters, [key]: value })
    setPage(0) // Reset pagination
  }

  const handleEdit = async (writeupId: number) => {
    // TODO: Open edit dialog
    console.log('Edit writeup:', writeupId)
  }

  const handleDelete = async (writeupId: number) => {
    const ok = await confirm({ title: 'Delete Writeup', message: 'Are you sure you want to delete this writeup?' })
    if (!ok) return

    try {
      await deleteWriteup.mutateAsync(writeupId)
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to delete writeup'))
    }
  }

  // Get unique dorms and pods (placeholder - needs room assignment data)
  const uniqueDorms: string[] = []
  const uniquePods: number[] = []

  if (loadingWriteups) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
          Writeup Analytics
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={() => refetch()}>
            Refresh
          </Button>
          <ToggleButtonGroup
            value={showTable ? 'table' : 'charts'}
            exclusive
            onChange={(_, value) => value && setShowTable(value === 'table')}
            size="small"
          >
            <ToggleButton value="charts">
              <ChartIcon sx={{ mr: 1 }} /> Charts
            </ToggleButton>
            <ToggleButton value="table">
              <ListIcon sx={{ mr: 1 }} /> Table
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Filters - Extracted Component */}
      <Card sx={{ p: 2, mb: 3 }}>
        <AnalyticsFilters
          filters={filters}
          youths={youths}
          offenseCategories={offenseCategories}
          staff={staff}
          uniqueDorms={uniqueDorms}
          uniquePods={uniquePods}
          onFilterChange={handleFilterChange}
        />
      </Card>

      {/* Statistics - Extracted Component */}
      <AnalyticsStats
        totalWriteups={totalWriteups}
        avgPerMonth={avgPerMonth}
        uniqueYouths={uniqueYouths}
      />

      {/* Charts or Table View */}
      {!showTable ? (
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <TimelineChart data={chartData.timelineData} />
          </Grid>
          <Grid item xs={12} md={6}>
            <OffenseCategoryChart data={chartData.offenseCategoryData} />
          </Grid>
          <Grid item xs={12} md={6}>
            <DormDistributionChart data={chartData.dormData} />
          </Grid>
        </Grid>
      ) : (
        <Card>
          <WriteupAnalyticsTable
            writeups={filteredWriteups}
            youths={youths}
            offenseCategories={offenseCategories}
            page={page}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={(rows) => {
              setRowsPerPage(rows)
              setPage(0)
            }}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        </Card>
      )}
      {ConfirmDialogComponent}
    </Box>
  )
}

export default WriteupAnalytics
