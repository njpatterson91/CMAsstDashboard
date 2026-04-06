import React, { useMemo, useState, useCallback } from 'react'
import type { Theme } from '@mui/material'
import {
  Box,
  Typography,
  Avatar,
  Paper,
  Chip,
  useTheme,
  TextField,
  InputAdornment,
  Badge,
  Button,
  IconButton,
  Tooltip,
  List,
  ListItemButton,
  ListItemText,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import PersonIcon from '@mui/icons-material/Person'
import DownloadIcon from '@mui/icons-material/Download'
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import BlockIcon from '@mui/icons-material/Block'
import ClearAllIcon from '@mui/icons-material/ClearAll'
import ExcelJS from 'exceljs'
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from '@hello-pangea/dnd'
import { useQueryClient } from '@tanstack/react-query'
import { useYouth } from '../hooks/queries/useYouth'
import { useStaff } from '../hooks/queries/useStaff'
import { useUpdateYouth } from '../hooks/mutations/useYouthMutations'
import type { Youth, UpdateYouthData } from '../types'
import { useSnackbar } from '../context/SnackbarContext'

const UNASSIGNED_ID = 'unassigned'

const PHASE_COLORS: Record<string, string> = {
  'Phase 1': '#ef5350',
  'Phase 2': '#ff9800',
  'Phase 3': '#fdd835',
  'Phase 4': '#66bb6a',
  'Phase 5': '#42a5f5',
}

const CaseloadManager: React.FC = () => {
  const theme = useTheme()
  const queryClient = useQueryClient()
  const { data: youth = [], isLoading: youthLoading } = useYouth(false)
  const { data: staff = [], isLoading: staffLoading } = useStaff()
  const updateYouth = useUpdateYouth()

  const [search, setSearch] = useState('')
  const { showSnackbar } = useSnackbar()

  const [dismissTarget, setDismissTarget] = useState<Youth | null>(null)
  const [clearAllConfirm, setClearAllConfirm] = useState(false)

  const caseManagers = useMemo(
    () =>
      staff
        .filter((s) => s.position === 'Case Manager')
        .sort((a, b) => a.last_name.localeCompare(b.last_name)),
    [staff],
  )

  const exportToExcel = async () => {
    const cmGroups = caseManagers.map((cm) => ({
      name: `${cm.first_name} ${cm.last_name}`,
      ext: cm.phone || '',
      youth: youth
        .filter((y) => y.case_manager_id === cm.id)
        .sort((a, b) => a.last_name.localeCompare(b.last_name)),
    }))
    const unassigned = youth
      .filter((y) => !y.case_manager_id)
      .sort((a, b) => a.last_name.localeCompare(b.last_name))

    const allColumns = [
      { name: 'Unassigned', ext: '', youth: unassigned },
      ...cmGroups,
    ]

    const wb = new ExcelJS.Workbook()
    const ws = wb.addWorksheet('Caseload Assignments')

    // Total columns used: 3 data columns + 2 spacer columns = 5
    const totalCols = Math.min(allColumns.length, 3) * 2 - 1
    // Merge row 1 across all columns and center the title
    ws.mergeCells(1, 1, 1, Math.max(totalCols, 1))
    const titleCell = ws.getCell(1, 1)
    const dateStr = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    titleCell.value = `CM Caseload — ${dateStr}`
    titleCell.font = { bold: true, size: 16 }
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
    ws.getRow(1).height = 32

    const thinBorder: Partial<ExcelJS.Borders> = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' },
    }

    const COLS_PER_ROW = 3
    // Split groups into rows of 3
    const groupRows: typeof allColumns[] = []
    for (let i = 0; i < allColumns.length; i += COLS_PER_ROW) {
      groupRows.push(allColumns.slice(i, i + COLS_PER_ROW))
    }

    let currentRow = 3 // start after merged title (row 1) and a blank row
    const pageBreakRows: number[] = []

    for (const groupRow of groupRows) {
      const headerRow = currentRow
      const dataStartRow = currentRow + 1

      let col = 1
      let maxYouthInRow = 0

      for (let g = 0; g < groupRow.length; g++) {
        const group = groupRow[g]

        // Split youth by security level, alphabetical within each
        const staffSecure = group.youth
          .filter((y) => y.security_level === 'Staff Secure')
          .sort((a, b) => a.last_name.localeCompare(b.last_name))
        const hardwareSecure = group.youth
          .filter((y) => y.security_level === 'Hardware Secure')
          .sort((a, b) => a.last_name.localeCompare(b.last_name))
        const other = group.youth
          .filter((y) => y.security_level !== 'Staff Secure' && y.security_level !== 'Hardware Secure')
          .sort((a, b) => a.last_name.localeCompare(b.last_name))

        // Header cell
        const headerCell = ws.getCell(headerRow, col)
        const extStr = group.ext ? ` Ext: ${group.ext}` : ''
        headerCell.value = `${group.name} (${group.youth.length})${extStr}`
        headerCell.font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } }
        headerCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: group.name === 'Unassigned' ? 'FFFF9800' : 'FF1976D2' },
        }
        headerCell.alignment = { horizontal: 'center', vertical: 'middle' }
        headerCell.border = thinBorder

        // Write youth grouped by security level with sub-headers
        let row = dataStartRow

        const writeSecurityGroup = (
          label: string,
          list: Youth[],
          bgArgb: string,
          labelBgArgb: string,
        ) => {
          if (list.length === 0) return
          // Sub-header
          const subCell = ws.getCell(row, col)
          subCell.value = `— ${label} (${list.length}) —`
          subCell.font = { bold: true, size: 10, italic: true }
          subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: labelBgArgb } }
          subCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
          subCell.border = thinBorder
          row++

          for (const y of list) {
            const cell = ws.getCell(row, col)
            cell.value = `${y.last_name}, ${y.first_name}`
            cell.alignment = { vertical: 'middle', wrapText: true }
            cell.border = thinBorder
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } }
            row++
          }
        }

        writeSecurityGroup('Staff Secure', staffSecure, 'FFBBDEFB', 'FF90CAF9')
        writeSecurityGroup('Hardware Secure', hardwareSecure, 'FFC8E6C9', 'FFA5D6A7')

        // Any youth without a security level
        if (other.length > 0) {
          for (const y of other) {
            const cell = ws.getCell(row, col)
            cell.value = `${y.last_name}, ${y.first_name}`
            cell.alignment = { vertical: 'middle', wrapText: true }
            cell.border = thinBorder
            row++
          }
        }

        const totalRowsUsed = row - dataStartRow
        maxYouthInRow = Math.max(maxYouthInRow, totalRowsUsed)

        // Column width — account for header text (name + count + ext)
        const headerLen = `${group.name} (${group.youth.length})${extStr}`.length
        const maxLen = Math.max(
          headerLen,
          ...group.youth.map((y) => `${y.last_name}, ${y.first_name}`.length),
          22, // minimum readable width
        )
        ws.getColumn(col).width = maxLen + 4

        col++

        // Spacer column between groups in the same row
        if (g < groupRow.length - 1) {
          ws.getColumn(col).width = 2
          col++
        }
      }

      // Set header row height
      ws.getRow(headerRow).height = 24

      // Move past this section: header + youth rows + 1 blank spacer row
      currentRow = dataStartRow + maxYouthInRow + 2
      // Record where the next group starts for page breaks
      pageBreakRows.push(currentRow)
    }

    // Page setup: landscape, fit all columns to one page width, repeat title row
    ws.pageSetup = {
      orientation: 'portrait',
      paperSize: 9, // A4 (use 1 for Letter)
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0, // as many pages tall as needed
      printTitlesRow: '1:1',
      margins: {
        left: 0.4,
        right: 0.4,
        top: 0.5,
        bottom: 0.5,
        header: 0.3,
        footer: 0.3,
      },
    }

    // Add horizontal page breaks between each row-of-3 group so CMs don't split
    // Skip the last entry since there's nothing after it
    for (let i = 0; i < pageBreakRows.length - 1; i++) {
      ws.addRow([]) // ensure the row exists
      // pageBreakRows[i] points to the spacer row — break there
      ws.getRow(pageBreakRows[i] - 1).addPageBreak()
    }

    const buffer = await wb.xlsx.writeBuffer()
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `caseload_assignments_${new Date().toISOString().slice(0, 10)}.xlsx`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  // Build columns: one per CM + unassigned
  const columns = useMemo(() => {
    const q = search.toLowerCase()
    const filterYouth = (list: Youth[]) =>
      q
        ? list.filter(
            (y) =>
              `${y.first_name} ${y.last_name}`.toLowerCase().includes(q) ||
              y.first_name.toLowerCase().includes(q) ||
              y.last_name.toLowerCase().includes(q),
          )
        : list

    const cmColumns = caseManagers.map((cm) => ({
      id: String(cm.id),
      title: `${cm.first_name} ${cm.last_name}`,
      youth: filterYouth(
        youth
          .filter((y) => y.case_manager_id === cm.id)
          .sort((a, b) => a.last_name.localeCompare(b.last_name)),
      ),
    }))

    const unassigned = {
      id: UNASSIGNED_ID,
      title: 'Unassigned',
      youth: filterYouth(
        youth
          .filter((y) => !y.case_manager_id)
          .sort((a, b) => a.last_name.localeCompare(b.last_name)),
      ),
    }

    return [unassigned, ...cmColumns]
  }, [youth, caseManagers, search])

  const handleDragEnd = (result: DropResult) => {
    const { draggableId, destination, source } = result
    if (!destination) return
    if (destination.droppableId === source.droppableId && destination.index === source.index) return

    const youthId = Number(draggableId)
    const newCmId =
      destination.droppableId === UNASSIGNED_ID ? null : Number(destination.droppableId)

    // Optimistic update
    queryClient.setQueryData<Youth[]>(['youth', false], (old) =>
      old?.map((y) =>
        y.id === youthId
          ? { ...y, case_manager_id: newCmId ?? undefined }
          : y,
      ),
    )

    const mutationData: { id: number; case_manager_id?: number | null } = {
      id: youthId,
      case_manager_id: newCmId,
    }

    updateYouth.mutate(mutationData as UpdateYouthData, {
      onSuccess: () => {
        const targetCol = columns.find((c) => c.id === destination.droppableId)
        const youthRecord = youth.find((y) => y.id === youthId)
        const name = youthRecord
          ? `${youthRecord.first_name} ${youthRecord.last_name}`
          : 'Youth'
        showSnackbar(`${name} → ${targetCol?.title ?? 'Unassigned'}`, 'success')
      },
      onError: () => {
        // Rollback
        queryClient.invalidateQueries({ queryKey: ['youth'] })
        showSnackbar('Failed to reassign — reverted', 'error')
      },
    })
  }

  // Unassign a youth (move to Unassigned)
  const handleUnassign = useCallback(
    (youthId: number) => {
      const youthRecord = youth.find((y) => y.id === youthId)
      queryClient.setQueryData<Youth[]>(['youth', false], (old) =>
        old?.map((y) => (y.id === youthId ? { ...y, case_manager_id: undefined } : y)),
      )
      updateYouth.mutate({ id: youthId, case_manager_id: null } as UpdateYouthData, {
        onSuccess: () => {
          showSnackbar(`${youthRecord?.first_name} ${youthRecord?.last_name} → Unassigned`, 'success')
        },
        onError: () => {
          queryClient.invalidateQueries({ queryKey: ['youth'] })
          showSnackbar('Failed to unassign', 'error')
        },
      })
    },
    [youth, queryClient, updateYouth],
  )

  // Assign a youth to a CM column
  const handleAssign = useCallback(
    (youthId: number, cmId: number | null) => {
      const youthRecord = youth.find((y) => y.id === youthId)
      const cmName =
        cmId === null
          ? 'Unassigned'
          : (() => {
              const cm = caseManagers.find((c) => c.id === cmId)
              return cm ? `${cm.first_name} ${cm.last_name}` : 'CM'
            })()
      queryClient.setQueryData<Youth[]>(['youth', false], (old) =>
        old?.map((y) => (y.id === youthId ? { ...y, case_manager_id: cmId ?? undefined } : y)),
      )
      updateYouth.mutate({ id: youthId, case_manager_id: cmId } as UpdateYouthData, {
        onSuccess: () => {
          showSnackbar(`${youthRecord?.first_name} ${youthRecord?.last_name} → ${cmName}`, 'success')
        },
        onError: () => {
          queryClient.invalidateQueries({ queryKey: ['youth'] })
          showSnackbar('Failed to assign', 'error')
        },
      })
    },
    [youth, caseManagers, queryClient, updateYouth],
  )

  // Dismiss a youth (set status = 1)
  const handleDismiss = useCallback(() => {
    if (!dismissTarget) return
    const youthId = dismissTarget.id
    queryClient.setQueryData<Youth[]>(['youth', false], (old) =>
      old?.filter((y) => y.id !== youthId),
    )
    updateYouth.mutate({ id: youthId, status: 1 } as UpdateYouthData, {
      onSuccess: () => {
        showSnackbar(`${dismissTarget.first_name} ${dismissTarget.last_name} dismissed`, 'success')
        setDismissTarget(null)
      },
      onError: () => {
        queryClient.invalidateQueries({ queryKey: ['youth'] })
        showSnackbar('Failed to dismiss', 'error')
        setDismissTarget(null)
      },
    })
  }, [dismissTarget, queryClient, updateYouth])

  // Clear all assignments (move every youth to Unassigned)
  const handleClearAll = useCallback(() => {
    const assigned = youth.filter((y) => y.case_manager_id)
    if (assigned.length === 0) return
    // Optimistic update
    queryClient.setQueryData<Youth[]>(['youth', false], (old) =>
      old?.map((y) => ({ ...y, case_manager_id: undefined })),
    )
    let failed = 0
    let completed = 0
    assigned.forEach((y) => {
      updateYouth.mutate({ id: y.id, case_manager_id: null } as UpdateYouthData, {
        onSuccess: () => {
          completed++
          if (completed + failed === assigned.length) {
            showSnackbar(
              failed
                ? `Cleared ${completed} of ${assigned.length} (${failed} failed)`
                : `All ${completed} youth moved to Unassigned`,
              failed ? 'warning' : 'success',
            )
          }
        },
        onError: () => {
          failed++
          if (completed + failed === assigned.length) {
            queryClient.invalidateQueries({ queryKey: ['youth'] })
            showSnackbar(`Cleared ${completed} of ${assigned.length} (${failed} failed)`, 'warning')
          }
        },
      })
    })
    setClearAllConfirm(false)
  }, [youth, queryClient, updateYouth])

  if (youthLoading || staffLoading) {
    return (
      <Box sx={{ p: 4 }}>
        <Typography>Loading caseload data…</Typography>
      </Box>
    )
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 2 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Typography variant="h5" fontWeight={700}>
          Caseload Manager
        </Typography>
        <TextField
          size="small"
          placeholder="Search youth…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
          sx={{ width: 240 }}
        />
        <Typography variant="body2" color="text.secondary">
          {youth.length} active youth · {caseManagers.length} case managers
        </Typography>
        <Button
          size="small"
          variant="outlined"
          startIcon={<DownloadIcon />}
          onClick={exportToExcel}
        >
          Export Excel
        </Button>
        <Button
          size="small"
          variant="outlined"
          color="warning"
          startIcon={<ClearAllIcon />}
          onClick={() => setClearAllConfirm(true)}
        >
          Clear All
        </Button>
      </Box>

      {/* Board */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <Box
          sx={{
            display: 'flex',
            gap: 1.5,
            flex: 1,
            overflowX: 'auto',
            overflowY: 'hidden',
            pb: 1,
          }}
        >
          {columns.map((col) => (
            <Column
              key={col.id}
              col={col}
              theme={theme}
              allYouth={youth}
              onUnassign={handleUnassign}
              onAssign={handleAssign}
              onDismiss={setDismissTarget}
            />
          ))}
        </Box>
      </DragDropContext>

      {/* Dismiss confirmation dialog */}
      <Dialog open={!!dismissTarget} onClose={() => setDismissTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Dismiss Youth</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to dismiss{' '}
            <strong>
              {dismissTarget?.first_name} {dismissTarget?.last_name}
            </strong>
            ? They will be removed from the board.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDismissTarget(null)}>Cancel</Button>
          <Button onClick={handleDismiss} color="error" variant="contained">
            Dismiss
          </Button>
        </DialogActions>
      </Dialog>

      {/* Clear all confirmation dialog */}
      <Dialog open={clearAllConfirm} onClose={() => setClearAllConfirm(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Clear All Assignments</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Move <strong>all {youth.filter((y) => y.case_manager_id).length} assigned youth</strong> to
            Unassigned? This cannot be undone easily.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setClearAllConfirm(false)}>Cancel</Button>
          <Button onClick={handleClearAll} color="warning" variant="contained">
            Clear All
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

// ── Column ──────────────────────────────────────────────────

interface ColumnData {
  id: string
  title: string
  youth: Youth[]
}

interface ColumnProps {
  col: ColumnData
  theme: Theme
  allYouth: Youth[]
  onUnassign: (youthId: number) => void
  onAssign: (youthId: number, cmId: number | null) => void
  onDismiss: (youth: Youth) => void
}

const Column: React.FC<ColumnProps> = React.memo(
  ({ col, theme, allYouth, onUnassign, onAssign, onDismiss }) => {
    const isUnassigned = col.id === UNASSIGNED_ID
    const [addSearch, setAddSearch] = useState('')
    const [showSearch, setShowSearch] = useState(false)

    // Youth not already in this column (candidates for adding)
    const cmId = isUnassigned ? null : Number(col.id)
    const assignableYouth = useMemo(() => {
      const currentIds = new Set(col.youth.map((y) => y.id))
      return allYouth
        .filter((y) => !currentIds.has(y.id))
        .sort((a, b) => a.last_name.localeCompare(b.last_name))
    }, [allYouth, col.youth])

    const handleAddYouth = (youthId: number) => {
      onAssign(youthId, cmId)
      setAddSearch('')
      setShowSearch(false)
    }

    const filteredAssignable = addSearch.trim()
      ? assignableYouth.filter((y) => {
          const term = addSearch.toLowerCase()
          return (
            y.last_name.toLowerCase().includes(term) ||
            y.first_name.toLowerCase().includes(term)
          )
        }).slice(0, 8)
      : []

    return (
      <Paper
        variant="outlined"
        sx={{
          minWidth: 220,
          maxWidth: 260,
          width: 260,
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          bgcolor:
            theme.palette.mode === 'light'
              ? isUnassigned
                ? '#fff3e0'
                : theme.palette.grey[50]
              : isUnassigned
                ? 'rgba(255,152,0,0.08)'
                : theme.palette.grey[900],
          borderColor: isUnassigned ? theme.palette.warning.main : theme.palette.divider,
        }}
      >
        {/* Column header */}
        <Box
          sx={{
            px: 1.5,
            py: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            borderBottom: `1px solid ${theme.palette.divider}`,
          }}
        >
          {isUnassigned ? (
            <PersonIcon fontSize="small" color="warning" />
          ) : (
            <Avatar
              sx={{
                width: 24,
                height: 24,
                fontSize: '0.7rem',
                bgcolor: theme.palette.primary.main,
              }}
            >
              {col.title
                .split(' ')
                .map((w: string) => w[0])
                .join('')}
            </Avatar>
          )}
          <Typography variant="subtitle2" fontWeight={600} noWrap sx={{ flex: 1 }}>
            {col.title}
          </Typography>
          <Badge
            badgeContent={col.youth.length}
            color={isUnassigned ? 'warning' : 'primary'}
            max={99}
          >
            <Box sx={{ width: 8 }} />
          </Badge>
        </Box>

        {/* Droppable area */}
        <Droppable droppableId={col.id}>
          {(provided, snapshot) => (
            <Box
              ref={provided.innerRef}
              {...provided.droppableProps}
              sx={{
                flex: 1,
                overflowY: 'auto',
                overflowX: 'hidden',
                p: 0.75,
                display: 'flex',
                flexDirection: 'column',
                gap: 0.5,
                minHeight: 80,
                bgcolor: snapshot.isDraggingOver
                  ? theme.palette.mode === 'light'
                    ? 'rgba(25,118,210,0.06)'
                    : 'rgba(25,118,210,0.12)'
                  : 'transparent',
                transition: 'background-color 0.15s',
              }}
            >
              {col.youth.map((y, idx) => (
                <YouthCard
                  key={y.id}
                  youth={y}
                  index={idx}
                  theme={theme}
                  isUnassigned={isUnassigned}
                  onUnassign={onUnassign}
                  onDismiss={onDismiss}
                />
              ))}
              {provided.placeholder}
            </Box>
          )}
        </Droppable>

        {/* Inline add-youth search */}
        <Box sx={{ px: 0.75, pb: 0.75, pt: 0.5 }}>
          {showSearch ? (
            <>
              <TextField
                size="small"
                fullWidth
                autoFocus
                placeholder="Search youth…"
                value={addSearch}
                onChange={(e) => setAddSearch(e.target.value)}
                onBlur={() => {
                  // small delay so click on list item registers
                  setTimeout(() => { setShowSearch(false); setAddSearch('') }, 150)
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  ),
                }}
                sx={{ '& .MuiInputBase-root': { fontSize: '0.8rem', py: 0.25 } }}
              />
              {filteredAssignable.length > 0 && (
                <Paper
                  variant="outlined"
                  sx={{ maxHeight: 160, overflowY: 'auto', mt: 0.5, mx: 0 }}
                >
                  <List dense disablePadding>
                    {filteredAssignable.map((y) => (
                      <ListItemButton
                        key={y.id}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleAddYouth(y.id)}
                        sx={{ py: 0.25, px: 1 }}
                      >
                        <ListItemText
                          primary={`${y.last_name}, ${y.first_name}`}
                          primaryTypographyProps={{ variant: 'body2' }}
                        />
                      </ListItemButton>
                    ))}
                  </List>
                </Paper>
              )}
              {addSearch.trim() && filteredAssignable.length === 0 && (
                <Typography variant="caption" color="text.secondary" sx={{ pl: 0.5, pt: 0.25 }}>
                  No matches
                </Typography>
              )}
            </>
          ) : (
            <Button
              size="small"
              startIcon={<PersonAddIcon fontSize="small" />}
              onClick={() => setShowSearch(true)}
              fullWidth
              sx={{ textTransform: 'none', fontSize: '0.75rem', py: 0.25 }}
            >
              Add youth
            </Button>
          )}
        </Box>
      </Paper>
    )
  },
)

// ── Youth Card ──────────────────────────────────────────────

const SECURITY_COLORS: Record<string, string> = {
  'Staff Secure': '#1976d2',    // blue
  'Hardware Secure': '#388e3c', // green
}

const YouthCard: React.FC<{
  youth: Youth
  index: number
  theme: Theme
  isUnassigned: boolean
  onUnassign: (youthId: number) => void
  onDismiss: (youth: Youth) => void
}> = React.memo(({ youth, index, theme, isUnassigned, onUnassign, onDismiss }) => {
    const phaseColor = youth.current_phase ? PHASE_COLORS[youth.current_phase] : undefined
    const secColor = youth.security_level ? SECURITY_COLORS[youth.security_level] : undefined

    return (
      <Draggable draggableId={String(youth.id)} index={index}>
        {(provided, snapshot) => (
          <Paper
            ref={provided.innerRef}
            {...provided.draggableProps}
            {...provided.dragHandleProps}
            elevation={snapshot.isDragging ? 6 : 0}
            variant={snapshot.isDragging ? 'elevation' : 'outlined'}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.75,
              px: 1,
              py: 0.75,
              borderRadius: 1,
              cursor: 'grab',
              borderLeft: secColor ? `3px solid ${secColor}` : undefined,
              bgcolor: snapshot.isDragging
                ? theme.palette.mode === 'light'
                  ? '#e3f2fd'
                  : theme.palette.grey[800]
                : theme.palette.background.paper,
              '&:hover': {
                bgcolor:
                  theme.palette.mode === 'light'
                    ? theme.palette.grey[100]
                    : theme.palette.grey[800],
              },
              '&:hover .card-actions': { opacity: 1 },
              transition: 'background-color 0.1s, box-shadow 0.1s',
              userSelect: 'none',
            }}
          >
            <Avatar
              src={youth.photo_path || ''}
              sx={{ width: 30, height: 30, fontSize: '0.7rem' }}
            >
              {youth.first_name[0]}
              {youth.last_name[0]}
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" fontWeight={500} noWrap lineHeight={1.3}>
                {youth.last_name}, {youth.first_name}
              </Typography>
            </Box>
            {youth.current_phase && (
              <Chip
                label={youth.current_phase.replace('Phase ', 'P')}
                size="small"
                sx={{
                  height: 20,
                  fontSize: '0.65rem',
                  fontWeight: 600,
                  bgcolor: phaseColor ? `${phaseColor}22` : undefined,
                  color: phaseColor ?? 'text.secondary',
                  borderColor: phaseColor,
                  flexShrink: 0,
                }}
                variant="outlined"
              />
            )}
            {/* Action buttons — visible on hover */}
            <Box
              className="card-actions"
              sx={{
                display: 'flex',
                gap: 0,
                opacity: 0,
                transition: 'opacity 0.15s',
                flexShrink: 0,
              }}
            >
              {!isUnassigned && (
                <Tooltip title="Unassign">
                  <IconButton
                    size="small"
                    sx={{ p: 0.25 }}
                    aria-label="Unassign"
                    onClick={(e) => {
                      e.stopPropagation()
                      onUnassign(youth.id)
                    }}
                  >
                    <RemoveCircleOutlineIcon sx={{ fontSize: 16, color: 'warning.main' }} />
                  </IconButton>
                </Tooltip>
              )}
              <Tooltip title="Dismiss">
                <IconButton
                  size="small"
                  sx={{ p: 0.25 }}
                  aria-label="Dismiss"
                  onClick={(e) => {
                    e.stopPropagation()
                    onDismiss(youth)
                  }}
                >
                  <BlockIcon sx={{ fontSize: 16, color: 'error.main' }} />
                </IconButton>
              </Tooltip>
            </Box>
          </Paper>
        )}
      </Draggable>
    )
  },
)

export default CaseloadManager
