import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import {
  Box, Typography, Button, IconButton, CircularProgress, Alert,
  TextField, Tooltip, Menu, MenuItem, ListItemIcon, ListItemText,
  Snackbar, Checkbox, Divider,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import ViewColumnIcon from '@mui/icons-material/ViewColumn'
import GroupWorkIcon from '@mui/icons-material/GroupWork'
import SaveIcon from '@mui/icons-material/Save'
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline'
import FormatPaintIcon from '@mui/icons-material/FormatPaint'
import SearchIcon from '@mui/icons-material/Search'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import FunctionsIcon from '@mui/icons-material/Functions'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import DragIndicatorIcon from '@mui/icons-material/DragIndicator'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import FileDownloadIcon from '@mui/icons-material/FileDownload'
import UnfoldLessIcon from '@mui/icons-material/UnfoldLess'
import UnfoldMoreIcon from '@mui/icons-material/UnfoldMore'
import { useTheme as useMuiTheme, alpha } from '@mui/material/styles'
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd'

import { useQueryClient } from '@tanstack/react-query'
import { useSpreadsheet } from '../hooks/queries/useSpreadsheets'
import { useStaff } from '../hooks/queries/useStaff'
import {
  useUpdateSpreadsheet,
  useCreateColumn, useUpdateColumn, useDeleteColumn,
  useCreateGroup, useUpdateGroup, useDeleteGroup,
  useCreateRow, useDeleteRow, useUpdateRow, useDuplicateRow,
  useReorderRows,
  useUpdateCell,
} from '../hooks/mutations/useSpreadsheetMutations'
import { useSpreadsheetWS } from '../hooks/useSpreadsheetWS'

import PresenceBar from '../components/spreadsheet/PresenceBar'
import AddColumnDialog from '../components/spreadsheet/AddColumnDialog'
import GroupHeader from '../components/spreadsheet/GroupHeader'
import CommentPanel from '../components/spreadsheet/CommentPanel'
import FormulaBar from '../components/spreadsheet/FormulaBar'
import ConditionalFormatDialog from '../components/spreadsheet/ConditionalFormatDialog'
import ColumnHeaderMenu from '../components/spreadsheet/ColumnHeaderMenu'
import { useConfirmDialog } from '../hooks/useConfirmDialog'
import type { ConditionalFormatRule } from '../components/spreadsheet/ConditionalFormatDialog'
import type {
  ColumnConfig, SpreadsheetRowData, CreateColumnData, SpreadsheetColumn,
} from '../types/spreadsheet'
import type { Staff } from '../types'

import '../styles/monday-grid.css'

/* Monday.com brand palette for groups */
const MONDAY_COLORS = ['#0073ea', '#00c875', '#e2445c', '#fdab3d', '#a25ddc', '#579bfc', '#ff642e', '#cab641', '#9cd326', '#037f4c']

/* Stable avatar color from name */
const AVATAR_COLORS = ['#0073ea', '#00c875', '#e2445c', '#fdab3d', '#a25ddc', '#579bfc', '#ff642e', '#cab641']
const getAvatarColor = (name: string) => {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

/* ── Helpers ─────────────────────────────────────────────── */

/** Get display value for a cell */
function getCellValue(row: SpreadsheetRowData, columnId: number): unknown {
  return row[`col_${columnId}`]
}

/** Get cell DB id from row data */
function getCellDbId(row: SpreadsheetRowData, columnId: number): number | null {
  const ids = row._cellIds as Record<string, number> | undefined
  return ids?.[`col_${columnId}`] ?? null
}

/** Evaluate conditional format rules for a cell value */
function getCondStyle(value: unknown, rules: ColumnConfig['conditionalFormatting']): React.CSSProperties | undefined {
  if (!rules || rules.length === 0) return undefined
  const val = value != null ? String(value) : ''
  for (const rule of rules) {
    let match = false
    const ruleVal = rule.value != null ? String(rule.value) : ''
    switch (rule.condition) {
      case 'equals': match = val === ruleVal; break
      case 'contains': match = val.includes(ruleVal); break
      case 'greaterThan': match = Number(val) > Number(ruleVal); break
      case 'lessThan': match = Number(val) < Number(ruleVal); break
      case 'isEmpty': match = !val; break
      case 'isNotEmpty': match = !!val; break
    }
    if (match) return { backgroundColor: rule.bgColor, color: rule.textColor }
  }
  return undefined
}

/** Format a date string for display */
function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return ''
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return dateStr
  }
}

/** Check if a row matches search text */
function rowMatchesSearch(row: SpreadsheetRowData, columns: SpreadsheetColumn[], searchText: string, staffList: Staff[]): boolean {
  if (!searchText) return true
  const lower = searchText.toLowerCase()
  for (const col of columns) {
    const val = getCellValue(row, col.id)
    if (val == null) continue
    if (col.column_type === 'person') {
      const staff = staffList.find(s => s.id === Number(val))
      const name = staff ? `${staff.first_name} ${staff.last_name}` : String(val)
      if (name.toLowerCase().includes(lower)) return true
    } else {
      if (String(val).toLowerCase().includes(lower)) return true
    }
  }
  return false
}

/* ── Types ───────────────────────────────────────────────── */

interface EditingCell {
  rowId: number
  columnId: number
}

interface PopoverCell {
  rowId: number
  columnId: number
  type: 'status' | 'dropdown' | 'person'
}

interface SpreadsheetViewProps {
  id?: string
}

/* ── Main Component ──────────────────────────────────────── */

const SpreadsheetView: React.FC<SpreadsheetViewProps> = ({ id: rawId }) => {
  const id = rawId ? parseInt(rawId, 10) : 0
  const queryClient = useQueryClient()
  const { data: sheet, isLoading, error } = useSpreadsheet(id)
  const { data: staffList = [] } = useStaff()
  const theme = useMuiTheme()
  const isDark = theme.palette.mode === 'dark'
  const { confirm, ConfirmDialogComponent } = useConfirmDialog()

  const updateSheet = useUpdateSpreadsheet()
  const createColumn = useCreateColumn(id)
  const updateColumn = useUpdateColumn(id)
  const deleteColumn = useDeleteColumn(id)
  const createGroup = useCreateGroup(id)
  const updateGroup = useUpdateGroup(id)
  const deleteGroup = useDeleteGroup(id)
  const createRow = useCreateRow(id)
  const deleteRow = useDeleteRow(id)
  const updateRow = useUpdateRow(id)
  const duplicateRow = useDuplicateRow(id)
  const reorderRows = useReorderRows(id)
  const updateCell = useUpdateCell(id)

  // WebSocket collaboration
  const {
    sendCellUpdate, sendCellFocus, sendCellBlur,
    connectedUsers, isConnected, onCellUpdateRef,
  } = useSpreadsheetWS(id)

  // UI state
  const [editingName, setEditingName] = useState(false)
  const [sheetName, setSheetName] = useState('')
  const [addColumnOpen, setAddColumnOpen] = useState(false)
  const [collapsedGroups, setCollapsedGroups] = useState<Set<number>>(new Set())
  const [commentPanelOpen, setCommentPanelOpen] = useState(false)
  const [selectedCellId, setSelectedCellId] = useState<number | null>(null)
  const [selectedCellLabel, setSelectedCellLabel] = useState('')
  const [condFormatOpen, setCondFormatOpen] = useState(false)
  const [condFormatColumn, setCondFormatColumn] = useState<SpreadsheetColumn | null>(null)
  const [condFormatRules, setCondFormatRules] = useState<ConditionalFormatRule[]>([])
  const [formulaBarValue, setFormulaBarValue] = useState<string | null>(null)
  const [formulaBarCol, setFormulaBarCol] = useState('')
  const [formulaBarRow, setFormulaBarRow] = useState(0)
  const [formulaBarIsFormula, setFormulaBarIsFormula] = useState(false)
  const [formulaBarRowId, setFormulaBarRowId] = useState<number | null>(null)
  const [formulaBarColId, setFormulaBarColId] = useState<number | null>(null)
  const [showFormulaBar, setShowFormulaBar] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [moreMenuAnchor, setMoreMenuAnchor] = useState<HTMLElement | null>(null)

  // Cell editing state
  const [selectedCell, setSelectedCell] = useState<{ rowId: number; columnId: number } | null>(null)
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null)
  const [editValue, setEditValue] = useState('')
  const [popoverCell, setPopoverCell] = useState<PopoverCell | null>(null)

  // Snackbar for error/success feedback
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'error' | 'success' }>({ open: false, message: '', severity: 'error' })

  // Person search in popover
  const [personSearch, setPersonSearch] = useState('')

  // Column header context menu
  const [colMenuAnchor, setColMenuAnchor] = useState<HTMLElement | null>(null)
  const [colMenuColumn, setColMenuColumn] = useState<SpreadsheetColumn | null>(null)

  // Sort state (client-side)
  const [sortColumn, setSortColumn] = useState<number | null>(null)
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  // Row selection
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set())

  // Focused cell (keyboard navigation — separate from editing)
  const [focusedCell, setFocusedCell] = useState<{ rowId: number; columnId: number } | null>(null)

  // Column resize
  const [resizingCol, setResizingCol] = useState<number | null>(null)
  const [resizeStartX, setResizeStartX] = useState(0)
  const [resizeStartWidth, setResizeStartWidth] = useState(0)
  const [columnWidths, setColumnWidths] = useState<Record<number, number>>({})

  // Refs
  const editInputRef = useRef<HTMLInputElement>(null)
  const dateInputRef = useRef<HTMLInputElement>(null)
  const cancellingRef = useRef(false)
  const boardBodyRef = useRef<HTMLDivElement>(null)

  // Handle remote cell updates via WebSocket — invalidate query to refetch latest data
  useEffect(() => {
    onCellUpdateRef.current = () => {
      queryClient.invalidateQueries({ queryKey: ['spreadsheet', id] })
    }
    return () => { onCellUpdateRef.current = null }
  }, [onCellUpdateRef, queryClient, id])

  // Build row data from sheet detail
  const allRowData: SpreadsheetRowData[] = useMemo(() => {
    if (!sheet) return []
    return sheet.rows.map(row => {
      const rd: SpreadsheetRowData = {
        _rowId: row.id,
        _groupId: row.group_id,
        _parentRowId: row.parent_row_id,
        _position: row.position,
        _cellIds: {} as Record<string, number>,
      }
      for (const cell of row.cells) {
        const col = sheet.columns.find(c => c.id === cell.column_id)
        if (!col) continue
        const colKey = `col_${cell.column_id}`;
        (rd._cellIds as Record<string, number>)[colKey] = cell.id
        if (col.column_type === 'number') {
          rd[colKey] = cell.value_number
        } else if (col.column_type === 'date') {
          rd[colKey] = cell.value_date
        } else if (col.column_type === 'person') {
          rd[colKey] = cell.value_number
        } else {
          rd[colKey] = cell.value_text ?? cell.computed_value
        }
      }
      return rd
    })
  }, [sheet])

  // Organize rows by group
  const groupedRows = useMemo(() => {
    if (!sheet) return []
    const groups = sheet.groups || []
    const ungroupedRows = allRowData.filter(r => !r._groupId)
    const sections: Array<{ group: typeof groups[0] | null; rows: SpreadsheetRowData[] }> = []
    for (const grp of groups) {
      const rows = allRowData.filter(r => r._groupId === grp.id)
      sections.push({ group: grp, rows })
    }
    if (ungroupedRows.length > 0 || groups.length === 0) {
      sections.push({ group: null, rows: ungroupedRows })
    }
    return sections
  }, [sheet, allRowData])

  // Parse column configs once
  const columnConfigs = useMemo(() => {
    if (!sheet) return new Map<number, ColumnConfig>()
    const map = new Map<number, ColumnConfig>()
    for (const col of sheet.columns) {
      let cfg: ColumnConfig = {}
      try { if (col.config) cfg = JSON.parse(col.config) } catch { /* ignore */ }
      map.set(col.id, cfg)
    }
    return map
  }, [sheet])

  /* ── Cell interaction handlers ─────────────────────────── */

  /** Sort rows within groups (client side) */
  const sortRows = useCallback((rows: SpreadsheetRowData[], columns: SpreadsheetColumn[]) => {
    if (sortColumn == null) return rows
    const col = columns.find(c => c.id === sortColumn)
    if (!col) return rows
    return [...rows].sort((a, b) => {
      const va = getCellValue(a, sortColumn)
      const vb = getCellValue(b, sortColumn)
      const sa = va != null ? String(va) : ''
      const sb = vb != null ? String(vb) : ''
      if (col.column_type === 'number') {
        const na = Number(sa) || 0
        const nb = Number(sb) || 0
        return sortDirection === 'asc' ? na - nb : nb - na
      }
      const cmp = sa.localeCompare(sb, undefined, { sensitivity: 'base' })
      return sortDirection === 'asc' ? cmp : -cmp
    })
  }, [sortColumn, sortDirection])

  /** Export board to CSV */
  const exportCSV = useCallback(() => {
    if (!sheet) return
    const cols = sheet.columns
    const header = cols.map(c => `"${c.name.replace(/"/g, '""')}"`).join(',')
    const rows = allRowData.map(row =>
      cols.map(col => {
        const val = getCellValue(row, col.id)
        if (val == null) return ''
        if (col.column_type === 'person') {
          const s = staffList.find(st => st.id === Number(val))
          return s ? `"${s.first_name} ${s.last_name}"` : ''
        }
        return `"${String(val).replace(/"/g, '""')}"`
      }).join(',')
    ).join('\n')
    const csv = `${header}\n${rows}`
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${sheet.name || 'spreadsheet'}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [sheet, allRowData, staffList])

  /** Copy focused cell value to clipboard */
  const copyCell = useCallback(() => {
    if (!focusedCell || !sheet) return
    const row = allRowData.find(r => r._rowId === focusedCell.rowId)
    if (!row) return
    const col = sheet.columns.find(c => c.id === focusedCell.columnId)
    if (!col) return
    const val = getCellValue(row, focusedCell.columnId)
    if (col.column_type === 'person' && val != null) {
      const s = staffList.find(st => st.id === Number(val))
      navigator.clipboard.writeText(s ? `${s.first_name} ${s.last_name}` : String(val))
    } else {
      navigator.clipboard.writeText(val != null ? String(val) : '')
    }
  }, [focusedCell, sheet, allRowData, staffList])

  /** Paste clipboard into focused cell */
  const pasteCell = useCallback(async () => {
    if (!focusedCell || !sheet) return
    const col = sheet.columns.find(c => c.id === focusedCell.columnId)
    if (!col || col.column_type === 'formula' || col.column_type === 'person' || col.column_type === 'status' || col.column_type === 'dropdown') return
    try {
      const text = await navigator.clipboard.readText()
      const cellData: Parameters<typeof updateCell.mutate>[0] = {
        row_id: focusedCell.rowId,
        column_id: focusedCell.columnId,
        value_text: null,
        value_number: null,
        value_date: null,
      }
      if (col.column_type === 'number') {
        cellData.value_number = text ? Number(text) : null
      } else if (col.column_type === 'date') {
        cellData.value_date = text || null
      } else {
        cellData.value_text = text || null
      }
      updateCell.mutate(cellData)
      sendCellUpdate(focusedCell.rowId, focusedCell.columnId, text || null)
    } catch { /* clipboard access denied */ }
  }, [focusedCell, sheet, updateCell, sendCellUpdate])

  /** Get a flat list of all visible row IDs in correct order */
  const flatRowIds = useMemo(() => {
    const ids: number[] = []
    for (const section of groupedRows) {
      if (section.group && collapsedGroups.has(section.group.id)) continue
      for (const row of section.rows) {
        ids.push(row._rowId as number)
      }
    }
    return ids
  }, [groupedRows, collapsedGroups])

  /** Ref for handleCellDoubleClick so the keyboard useEffect can call it without hoisting issues */
  const handleCellDoubleClickRef = useRef<(rowId: number, columnId: number) => void>(() => {})

  /** Keyboard navigation */
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't handle if user is in an input field or editing
      if (editingCell) return
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return
      if (!sheet || !focusedCell) {
        // If no focused cell but Ctrl+C/V, ignore
        return
      }

      const { rowId, columnId } = focusedCell
      const cols = sheet.columns

      // Copy / Paste
      if ((e.metaKey || e.ctrlKey) && e.key === 'c') {
        e.preventDefault()
        copyCell()
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'v') {
        e.preventDefault()
        pasteCell()
        return
      }

      // Enter: start editing
      if (e.key === 'Enter') {
        e.preventDefault()
        handleCellDoubleClickRef.current(rowId, columnId)
        return
      }

      // Delete / Backspace: clear cell
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        const col = cols.find(c => c.id === columnId)
        if (col && col.column_type !== 'formula') {
          updateCell.mutate({
            row_id: rowId,
            column_id: columnId,
            value_text: null,
            value_number: null,
            value_date: null,
          })
          sendCellUpdate(rowId, columnId, null)
        }
        return
      }

      // Arrow key navigation
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) {
        e.preventDefault()
        const colIdx = cols.findIndex(c => c.id === columnId)
        const rowIdx = flatRowIds.indexOf(rowId)
        if (colIdx < 0 || rowIdx < 0) return

        let newColIdx = colIdx
        let newRowIdx = rowIdx

        if (e.key === 'ArrowRight' || (e.key === 'Tab' && !e.shiftKey)) {
          newColIdx = Math.min(colIdx + 1, cols.length - 1)
        } else if (e.key === 'ArrowLeft' || (e.key === 'Tab' && e.shiftKey)) {
          newColIdx = Math.max(colIdx - 1, 0)
        } else if (e.key === 'ArrowDown') {
          newRowIdx = Math.min(rowIdx + 1, flatRowIds.length - 1)
        } else if (e.key === 'ArrowUp') {
          newRowIdx = Math.max(rowIdx - 1, 0)
        }

        const newRowId = flatRowIds[newRowIdx]
        const newColId = cols[newColIdx].id
        setFocusedCell({ rowId: newRowId, columnId: newColId })
        setSelectedCell({ rowId: newRowId, columnId: newColId })

        // Update formula bar
        const row = allRowData.find(r => r._rowId === newRowId)
        const col = cols[newColIdx]
        if (row && col) {
          const val = getCellValue(row, newColId)
          setFormulaBarValue(val != null ? String(val) : null)
          setFormulaBarCol(col.name)
          setFormulaBarRowId(newRowId)
          setFormulaBarColId(newColId)
          const cellDbId = getCellDbId(row, newColId)
          setSelectedCellId(cellDbId)
        }
        return
      }

      // Typing: start inline edit for text/number cells
      if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const col = cols.find(c => c.id === columnId)
        if (col && (col.column_type === 'text' || col.column_type === 'number')) {
          setEditingCell({ rowId, columnId })
          setEditValue(e.key)
          sendCellFocus(rowId, columnId)
          setTimeout(() => editInputRef.current?.focus(), 0)
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [editingCell, sheet, focusedCell, flatRowIds, allRowData, copyCell, pasteCell,
    updateCell, sendCellUpdate, sendCellFocus])

  /** Column resize handlers */
  const handleResizeStart = useCallback((e: React.MouseEvent, colId: number, currentWidth: number) => {
    e.preventDefault()
    e.stopPropagation()
    setResizingCol(colId)
    setResizeStartX(e.clientX)
    setResizeStartWidth(currentWidth)
  }, [])

  useEffect(() => {
    if (resizingCol == null) return
    const handleMouseMove = (e: MouseEvent) => {
      const diff = e.clientX - resizeStartX
      const newWidth = Math.max(60, resizeStartWidth + diff)
      setColumnWidths(prev => ({ ...prev, [resizingCol]: newWidth }))
    }
    const handleMouseUp = () => {
      if (resizingCol != null) {
        const finalWidth = columnWidths[resizingCol] ?? resizeStartWidth
        updateColumn.mutate({ colId: resizingCol, width: finalWidth })
      }
      setResizingCol(null)
    }
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [resizingCol, resizeStartX, resizeStartWidth, columnWidths, updateColumn])

  /** Row drag-and-drop */
  const handleDragEnd = useCallback((result: DropResult) => {
    if (!result.destination || !sheet) return
    const sourceGroupId = result.source.droppableId
    const destGroupId = result.destination.droppableId

    // Find all rows in the destination group
    const destSection = groupedRows.find(s =>
      (s.group ? String(s.group.id) : 'ungrouped') === destGroupId
    )
    if (!destSection) return

    const draggedRowId = parseInt(result.draggableId, 10)

    // If moved between groups, update the row's group_id
    if (sourceGroupId !== destGroupId) {
      const newGroupId = destGroupId === 'ungrouped' ? 0 : parseInt(destGroupId, 10)
      updateRow.mutate({ rowId: draggedRowId, group_id: newGroupId })
    }

    // Reorder within destination group
    const destRowIds = destSection.rows.map(r => r._rowId as number)
    // Remove the dragged item if it was already in
    const filtered = destRowIds.filter(id => id !== draggedRowId)
    // Insert at new position
    filtered.splice(result.destination.index, 0, draggedRowId)
    reorderRows.mutate({ ordered_ids: filtered })
  }, [sheet, groupedRows, updateRow, reorderRows])

  /** Row selection helpers */
  const toggleRowSelect = useCallback((rowId: number, shiftKey: boolean) => {
    setSelectedRows(prev => {
      const next = new Set(prev)
      if (shiftKey && prev.size > 0) {
        // Range select
        const lastSelected = Array.from(prev).pop()!
        const startIdx = flatRowIds.indexOf(lastSelected)
        const endIdx = flatRowIds.indexOf(rowId)
        const [from, to] = startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx]
        for (let i = from; i <= to; i++) {
          next.add(flatRowIds[i])
        }
      } else {
        if (next.has(rowId)) next.delete(rowId)
        else next.add(rowId)
      }
      return next
    })
  }, [flatRowIds])

  const selectAllRows = useCallback(() => {
    if (selectedRows.size === flatRowIds.length) {
      setSelectedRows(new Set())
    } else {
      setSelectedRows(new Set(flatRowIds))
    }
  }, [selectedRows, flatRowIds])

  const deleteSelectedRows = useCallback(async () => {
    if (selectedRows.size === 0) return
    const ok = await confirm({
      title: 'Delete Rows',
      message: `Delete ${selectedRows.size} selected row${selectedRows.size > 1 ? 's' : ''}?`,
    })
    if (ok) {
      for (const rowId of selectedRows) {
        deleteRow.mutate(rowId)
      }
      setSelectedRows(new Set())
    }
  }, [selectedRows, confirm, deleteRow])

  /** Collapse all / expand all */
  const toggleAllGroups = useCallback(() => {
    if (!sheet) return
    const allGroupIds = sheet.groups.map(g => g.id)
    if (collapsedGroups.size === allGroupIds.length) {
      setCollapsedGroups(new Set())
    } else {
      setCollapsedGroups(new Set(allGroupIds))
    }
  }, [sheet, collapsedGroups])

  const handleCellClick = useCallback((rowId: number, columnId: number, rowIndex: number) => {
    if (!sheet) return
    const row = allRowData.find(r => r._rowId === rowId)
    if (!row) return
    const col = sheet.columns.find(c => c.id === columnId)
    if (!col) return

    // Close any open popover when clicking a different cell
    if (popoverCell && (popoverCell.rowId !== rowId || popoverCell.columnId !== columnId)) {
      setPopoverCell(null)
      setPersonSearch('')
    }

    // Select cell
    setSelectedCell({ rowId, columnId })
    setFocusedCell({ rowId, columnId })
    const cellDbId = getCellDbId(row, columnId)
    setSelectedCellId(cellDbId)
    setSelectedCellLabel(`${col.name}, Row ${rowIndex + 1}`)

    // Update formula bar
    const val = getCellValue(row, columnId)
    setFormulaBarValue(val != null ? String(val) : null)
    setFormulaBarCol(col.name)
    setFormulaBarRow(rowIndex + 1)
    setFormulaBarIsFormula(col.column_type === 'formula')
    setFormulaBarRowId(rowId)
    setFormulaBarColId(columnId)
  }, [sheet, allRowData, popoverCell])

  const handleCellDoubleClick = useCallback((rowId: number, columnId: number) => {
    if (!sheet) return
    const col = sheet.columns.find(c => c.id === columnId)
    if (!col || col.column_type === 'formula') return

    // For status/dropdown/person — open popover instead of inline edit
    if (col.column_type === 'status' || col.column_type === 'dropdown') {
      setPopoverCell({ rowId, columnId, type: col.column_type as 'status' | 'dropdown' })
      return
    }
    if (col.column_type === 'person') {
      setPopoverCell({ rowId, columnId, type: 'person' })
      return
    }
    if (col.column_type === 'date') {
      // We handle date via the date input click
      setEditingCell({ rowId, columnId })
      const row = allRowData.find(r => r._rowId === rowId)
      const val = row ? getCellValue(row, columnId) : null
      setEditValue(val != null ? String(val) : '')
      sendCellFocus(rowId, columnId)
      setTimeout(() => dateInputRef.current?.showPicker?.(), 50)
      return
    }

    // Text / Number: open inline editing
    const row = allRowData.find(r => r._rowId === rowId)
    const val = row ? getCellValue(row, columnId) : null
    setEditingCell({ rowId, columnId })
    setEditValue(val != null ? String(val) : '')
    sendCellFocus(rowId, columnId)
    setTimeout(() => editInputRef.current?.focus(), 0)
  }, [sheet, allRowData, sendCellFocus])

  // Keep ref in sync for keyboard handler
  handleCellDoubleClickRef.current = handleCellDoubleClick

  /** Commit the current inline edit */
  const commitEdit = useCallback(() => {
    if (cancellingRef.current) return
    if (!editingCell || !sheet) return
    const { rowId, columnId } = editingCell
    const col = sheet.columns.find(c => c.id === columnId)
    if (!col) return

    const cellData: Parameters<typeof updateCell.mutate>[0] = {
      row_id: rowId,
      column_id: columnId,
      value_text: null,
      value_number: null,
      value_date: null,
    }

    if (col.column_type === 'number') {
      cellData.value_number = editValue ? Number(editValue) : null
    } else if (col.column_type === 'date') {
      cellData.value_date = editValue || null
    } else {
      cellData.value_text = editValue || null
    }

    updateCell.mutate(cellData)
    sendCellUpdate(rowId, columnId, editValue || null)
    sendCellBlur(rowId, columnId)
    setEditingCell(null)
    setEditValue('')
  }, [editingCell, editValue, sheet, updateCell, sendCellUpdate, sendCellBlur])

  /** Cancel editing */
  const cancelEdit = useCallback(() => {
    cancellingRef.current = true
    if (editingCell) {
      sendCellBlur(editingCell.rowId, editingCell.columnId)
    }
    setEditingCell(null)
    setEditValue('')
    // Reset flag after the blur event has had time to fire
    setTimeout(() => { cancellingRef.current = false }, 0)
  }, [editingCell, sendCellBlur])

  /** Handle popover selection (status/dropdown/person) */
  const handlePopoverSelect = useCallback((value: string | number | null) => {
    if (!popoverCell || !sheet) return
    const { rowId, columnId, type } = popoverCell
    const col = sheet.columns.find(c => c.id === columnId)
    if (!col) return

    const cellData: Parameters<typeof updateCell.mutate>[0] = {
      row_id: rowId,
      column_id: columnId,
      value_text: null,
      value_number: null,
      value_date: null,
    }

    if (type === 'person') {
      cellData.value_number = value != null ? Number(value) : null
    } else {
      cellData.value_text = value != null ? String(value) : null
    }

    updateCell.mutate(cellData)
    sendCellUpdate(rowId, columnId, value)
    setPopoverCell(null)
  }, [popoverCell, sheet, updateCell, sendCellUpdate])

  /** Handle keyboard in inline edit */
  const handleEditKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      commitEdit()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      cancelEdit()
    } else if (e.key === 'Tab') {
      e.preventDefault()
      commitEdit()
      // Move to next column
      if (editingCell && sheet) {
        const colIdx = sheet.columns.findIndex(c => c.id === editingCell.columnId)
        if (colIdx >= 0 && colIdx < sheet.columns.length - 1) {
          const nextCol = sheet.columns[colIdx + 1]
          handleCellDoubleClick(editingCell.rowId, nextCol.id)
        }
      }
    }
  }, [commitEdit, cancelEdit, editingCell, sheet, handleCellDoubleClick])

  /* ── Actions ───────────────────────────────────────────── */

  const showError = useCallback((msg: string) => {
    setSnackbar({ open: true, message: msg, severity: 'error' })
  }, [])

  const mutationErrorHandler = useMemo(() => ({
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'An error occurred'
      showError(msg)
    },
  }), [showError])

  const handleAddColumn = (data: CreateColumnData) => {
    createColumn.mutate(data, mutationErrorHandler)
  }

  const handleAddRowToGroup = (groupId?: number) => {
    createRow.mutate({ group_id: groupId }, mutationErrorHandler)
  }

  const handleAddRow = () => {
    const groupId = sheet?.groups?.[0]?.id ?? undefined
    handleAddRowToGroup(groupId)
  }

  const handleAddGroup = () => {
    createGroup.mutate({ name: 'New Group' }, mutationErrorHandler)
  }

  const toggleGroupCollapse = (groupId: number) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev)
      if (next.has(groupId)) next.delete(groupId)
      else next.add(groupId)
      return next
    })
  }

  const handleSaveName = () => {
    if (sheetName.trim() && sheetName !== sheet?.name) {
      updateSheet.mutate({ id, name: sheetName.trim() })
    }
    setEditingName(false)
  }

  const handleFormulaBarSubmit = (value: string) => {
    if (formulaBarRowId == null || formulaBarColId == null || !sheet) return
    const col = sheet.columns.find(c => c.id === formulaBarColId)
    if (!col) return
    const cellData: Parameters<typeof updateCell.mutate>[0] = {
      row_id: formulaBarRowId,
      column_id: formulaBarColId,
      value_text: null,
      value_number: null,
      value_date: null,
    }
    if (col.column_type === 'number') {
      cellData.value_number = value ? Number(value) : null
    } else {
      cellData.value_text = value || null
    }
    updateCell.mutate(cellData)
  }

  const handleOpenCondFormat = () => {
    if (!sheet || sheet.columns.length === 0) return
    const col = formulaBarColId
      ? sheet.columns.find(c => c.id === formulaBarColId) ?? sheet.columns[0]
      : sheet.columns[0]
    setCondFormatColumn(col)
    let existingRules: ConditionalFormatRule[] = []
    try {
      if (col.config) {
        const cfg = JSON.parse(col.config)
        const conditionFromStored: Record<string, string> = {
          equals: 'equals', notEquals: 'equals', contains: 'contains',
          greaterThan: 'greater_than', lessThan: 'less_than',
          isEmpty: 'is_empty', isNotEmpty: 'is_not_empty',
        }
        existingRules = (cfg.conditionalFormatting || []).map((r: { condition: string; value?: string | number; bgColor?: string; textColor?: string }) => ({
          condition: conditionFromStored[r.condition] || r.condition,
          value: r.value != null ? String(r.value) : '',
          backgroundColor: r.bgColor || '#ffffff',
          textColor: r.textColor || '#000000',
        }))
      }
    } catch { /* ignore */ }
    setCondFormatRules(existingRules)
    setCondFormatOpen(true)
  }

  const handleSaveCondFormat = (rules: ConditionalFormatRule[]) => {
    if (!condFormatColumn) return
    let existingConfig: ColumnConfig = {}
    try {
      if (condFormatColumn.config) existingConfig = JSON.parse(condFormatColumn.config)
    } catch { /* ignore */ }
    const conditionMap: Record<string, string> = {
      equals: 'equals', contains: 'contains',
      greater_than: 'greaterThan', less_than: 'lessThan',
      is_empty: 'isEmpty', is_not_empty: 'isNotEmpty',
    }
    existingConfig.conditionalFormatting = rules.map(r => ({
      condition: (conditionMap[r.condition] || r.condition) as 'equals' | 'notEquals' | 'greaterThan' | 'lessThan' | 'contains' | 'isEmpty' | 'isNotEmpty',
      value: r.value,
      bgColor: r.backgroundColor,
      textColor: r.textColor,
    }))
    updateColumn.mutate({
      colId: condFormatColumn.id,
      config: JSON.stringify(existingConfig),
    })
  }

  /* ── Cell rendering helpers ────────────────────────────── */

  const renderCellContent = (row: SpreadsheetRowData, col: SpreadsheetColumn, rowIndex: number) => {
    const columnId = col.id
    const rowId = row._rowId as number
    const value = getCellValue(row, columnId)
    const config = columnConfigs.get(columnId) || {}
    const condRules = config.conditionalFormatting
    const condStyle = getCondStyle(value, condRules)
    const isEditing = editingCell?.rowId === rowId && editingCell?.columnId === columnId
    const isSelected = selectedCell?.rowId === rowId && selectedCell?.columnId === columnId
    const isPopoverOpen = popoverCell?.rowId === rowId && popoverCell?.columnId === columnId

    // Check if another user is editing this cell
    const remoteEditor = connectedUsers.find(
      u => u.editing_cell?.row_id === rowId && u.editing_cell?.column_id === columnId
    )

    const cellClasses = [
      isSelected && !isEditing ? 'monday-cell-selected' : '',
      isEditing ? 'monday-cell-editing' : '',
      remoteEditor ? 'monday-cell-remote-edit' : '',
      focusedCell?.rowId === rowId && focusedCell?.columnId === columnId && !isEditing ? 'monday-cell-focused' : '',
    ].filter(Boolean).join(' ')

    const cellKey = `${rowId}-${columnId}`

    // --- Status / Dropdown cell ---
    if (col.column_type === 'status' || col.column_type === 'dropdown') {
      const options = config.options || []
      const match = options.find(o => o.label === value)
      const bgColor = match?.color || (value ? '#579bfc' : undefined)

      return (
        <td
          key={cellKey}
          className={cellClasses}
          onClick={() => handleCellClick(rowId, columnId, rowIndex)}
          onDoubleClick={() => handleCellDoubleClick(rowId, columnId)}
          style={condStyle}
        >
          <div className="monday-cell-content" style={{ padding: '0 4px', justifyContent: 'center' }}>
            {value ? (
              <div
                className="monday-status-pill"
                style={{ backgroundColor: bgColor }}
                onClick={(e) => {
                  e.stopPropagation()
                  setPopoverCell({ rowId, columnId, type: col.column_type as 'status' | 'dropdown' })
                  handleCellClick(rowId, columnId, rowIndex)
                }}
              >
                <span>{String(value)}</span>
              </div>
            ) : (
              <div
                className="monday-status-empty"
                onClick={(e) => {
                  e.stopPropagation()
                  setPopoverCell({ rowId, columnId, type: col.column_type as 'status' | 'dropdown' })
                  handleCellClick(rowId, columnId, rowIndex)
                }}
              />
            )}
          </div>
          {/* Status/Dropdown Popover — Monday.com color tile grid */}
          {isPopoverOpen && (
            <>
              <div className="monday-popover-backdrop" onClick={() => setPopoverCell(null)} />
              <div className={`monday-cell-popover ${col.column_type === 'status' ? 'monday-status-popover' : ''}`}>
                {col.column_type === 'status' ? (
                  <div className="monday-status-grid">
                    {options.map(opt => (
                      <div
                        key={opt.label}
                        className="monday-status-tile"
                        style={{ backgroundColor: opt.color || '#579bfc' }}
                        onClick={(e) => { e.stopPropagation(); handlePopoverSelect(opt.label) }}
                      >
                        <span>{opt.label}</span>
                      </div>
                    ))}
                    {value != null && (
                      <div
                        className="monday-status-tile monday-status-tile-clear"
                        onClick={(e) => { e.stopPropagation(); handlePopoverSelect(null) }}
                      >
                        <span>✕</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    {options.map(opt => (
                      <div
                        key={opt.label}
                        className="popover-item"
                        onClick={(e) => { e.stopPropagation(); handlePopoverSelect(opt.label) }}
                      >
                        <span className="status-dot" style={{ background: opt.color || '#579bfc' }} />
                        {opt.label}
                      </div>
                    ))}
                    {value != null && (
                      <div
                        className="popover-item popover-item-clear"
                        onClick={(e) => { e.stopPropagation(); handlePopoverSelect(null) }}
                      >
                        Clear
                      </div>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </td>
      )
    }

    // --- Person cell ---
    if (col.column_type === 'person') {
      const staffId = value != null ? Number(value) : null
      const staff = staffId != null ? staffList.find(s => s.id === staffId) : null
      const displayName = staff ? `${staff.first_name} ${staff.last_name}` : (staffId ? `Staff #${staffId}` : '')
      const initials = displayName
        .split(' ')
        .map(w => w.charAt(0))
        .slice(0, 2)
        .join('')
        .toUpperCase()
      const avatarColor = displayName ? getAvatarColor(displayName) : '#c4c4c4'

      return (
        <td
          key={cellKey}
          className={cellClasses}
          onClick={() => handleCellClick(rowId, columnId, rowIndex)}
          onDoubleClick={() => handleCellDoubleClick(rowId, columnId)}
          style={condStyle}
        >
          {staffId ? (
            <div
              className="monday-person-cell"
              onClick={(e) => {
                e.stopPropagation()
                setPopoverCell({ rowId, columnId, type: 'person' })
                handleCellClick(rowId, columnId, rowIndex)
              }}
            >
              <div className="monday-person-avatar" style={{ backgroundColor: avatarColor }}>
                <span>{initials}</span>
              </div>
              <span className="monday-person-name">{displayName}</span>
            </div>
          ) : (
            <div
              className="monday-person-empty"
              onClick={(e) => {
                e.stopPropagation()
                setPopoverCell({ rowId, columnId, type: 'person' })
                handleCellClick(rowId, columnId, rowIndex)
              }}
            >
              <div className="monday-person-empty-avatar">
                <PersonAddIcon sx={{ fontSize: 14, color: '#d0d4e4' }} />
              </div>
            </div>
          )}
          {/* Person popover */}
          {isPopoverOpen && (
            <>
              <div className="monday-popover-backdrop" onClick={() => { setPopoverCell(null); setPersonSearch('') }} />
              <div className="monday-cell-popover">
                <div style={{ padding: '6px 8px' }}>
                  <input
                    type="text"
                    placeholder="Search..."
                    value={personSearch}
                    onChange={e => setPersonSearch(e.target.value)}
                    onClick={e => e.stopPropagation()}
                    autoFocus
                    style={{
                      width: '100%',
                      border: '1px solid #e6e9ef',
                      borderRadius: 6,
                      padding: '5px 8px',
                      fontSize: 13,
                      outline: 'none',
                      boxSizing: 'border-box',
                      fontFamily: 'inherit',
                    }}
                  />
                </div>
                {staffList
                  .filter(s => {
                    if (!personSearch) return true
                    const name = `${s.first_name} ${s.last_name}`.toLowerCase()
                    return name.includes(personSearch.toLowerCase())
                  })
                  .map(s => {
                  const name = `${s.first_name} ${s.last_name}`
                  const ini = name.split(' ').map(w => w.charAt(0)).slice(0, 2).join('').toUpperCase()
                  return (
                    <div
                      key={s.id}
                      className="popover-item"
                      onClick={(e) => { e.stopPropagation(); handlePopoverSelect(s.id); setPersonSearch('') }}
                    >
                      <div className="monday-person-avatar" style={{ backgroundColor: getAvatarColor(name), width: 22, height: 22 }}>
                        <span style={{ fontSize: 9 }}>{ini}</span>
                      </div>
                      {name}
                    </div>
                  )
                })}
                {staffId && (
                  <div
                    className="popover-item popover-item-clear"
                    onClick={(e) => { e.stopPropagation(); handlePopoverSelect(null); setPersonSearch('') }}
                  >
                    Clear
                  </div>
                )}
              </div>
            </>
          )}
        </td>
      )
    }

    // --- Date cell ---
    if (col.column_type === 'date') {
      return (
        <td
          key={cellKey}
          className={cellClasses}
          onClick={() => handleCellClick(rowId, columnId, rowIndex)}
          onDoubleClick={() => handleCellDoubleClick(rowId, columnId)}
          style={condStyle}
        >
          <div className="monday-cell-content">
            {isEditing ? (
              <input
                ref={dateInputRef}
                type="date"
                className="monday-date-input"
                value={editValue || ''}
                onChange={e => setEditValue(e.target.value)}
                onBlur={commitEdit}
                onKeyDown={handleEditKeyDown}
                autoFocus
              />
            ) : value ? (
              <span className="monday-date-cell">
                <CalendarTodayIcon sx={{ fontSize: 13, mr: 0.5, color: 'text.secondary', verticalAlign: 'middle' }} />
                {formatDate(String(value))}
              </span>
            ) : (
              <span className="monday-date-empty">—</span>
            )}
          </div>
        </td>
      )
    }

    // --- Formula cell ---
    if (col.column_type === 'formula') {
      return (
        <td
          key={cellKey}
          className={cellClasses}
          onClick={() => handleCellClick(rowId, columnId, rowIndex)}
          style={condStyle}
        >
          <div className="monday-cell-content monday-cell-formula">
            {value != null ? String(value) : ''}
          </div>
        </td>
      )
    }

    // --- Number cell ---
    if (col.column_type === 'number') {
      return (
        <td
          key={cellKey}
          className={`monday-cell-number ${cellClasses}`}
          onClick={() => handleCellClick(rowId, columnId, rowIndex)}
          onDoubleClick={() => handleCellDoubleClick(rowId, columnId)}
          style={condStyle}
        >
          {isEditing ? (
            <input
              ref={editInputRef}
              type="number"
              className="monday-cell-input"
              value={editValue}
              onChange={e => setEditValue(e.target.value)}
              onBlur={commitEdit}
              onKeyDown={handleEditKeyDown}
              autoFocus
            />
          ) : (
            <div className="monday-cell-content" style={{ justifyContent: 'flex-end' }}>
              {value != null ? String(value) : ''}
            </div>
          )}
        </td>
      )
    }

    // --- Text cell (default) ---
    return (
      <td
        key={cellKey}
        className={cellClasses}
        onClick={() => handleCellClick(rowId, columnId, rowIndex)}
        onDoubleClick={() => handleCellDoubleClick(rowId, columnId)}
        style={condStyle}
      >
        {isEditing ? (
          <input
            ref={editInputRef}
            type="text"
            className="monday-cell-input"
            value={editValue}
            onChange={e => setEditValue(e.target.value)}
            onBlur={commitEdit}
            onKeyDown={handleEditKeyDown}
            autoFocus
          />
        ) : (
          <div className="monday-cell-content">
            {value != null ? String(value) : ''}
          </div>
        )}
      </td>
    )
  }

  /* ── Render the table for a group section ──────────────── */

  const renderGroupTable = (
    rows: SpreadsheetRowData[],
    groupColor: string,
    groupId: number | undefined,
    globalRowOffset: number,
  ) => {
    if (!sheet) return null
    const columns = sheet.columns

    // Filter rows by search
    const searchFiltered = searchText
      ? rows.filter(r => rowMatchesSearch(r, columns, searchText, staffList))
      : rows

    // Sort rows
    const filteredRows = sortRows(searchFiltered, columns)

    const droppableId = groupId != null ? String(groupId) : 'ungrouped'

    return (
      <>
        <div className="monday-table-scroll">
          <table className="monday-table" style={{ '--group-color': groupColor } as React.CSSProperties}>
            <thead>
              <tr>
                <th className="row-num-header" style={{ borderLeft: `6px solid ${groupColor}` }}>
                  <Checkbox
                    size="small"
                    checked={selectedRows.size > 0 && filteredRows.every(r => selectedRows.has(r._rowId as number))}
                    indeterminate={filteredRows.some(r => selectedRows.has(r._rowId as number)) && !filteredRows.every(r => selectedRows.has(r._rowId as number))}
                    onChange={selectAllRows}
                    sx={{ padding: 0, '& .MuiSvgIcon-root': { fontSize: 16 } }}
                  />
                </th>
                {columns.map(col => {
                  const w = columnWidths[col.id] ?? col.width ?? 150
                  const isSorted = sortColumn === col.id
                  return (
                    <th
                      key={col.id}
                      className={`col-header ${isSorted ? 'col-header-sorted' : ''}`}
                      style={{ width: w, minWidth: 80 }}
                      onContextMenu={(e) => {
                        e.preventDefault()
                        setColMenuAnchor(e.currentTarget)
                        setColMenuColumn(col)
                      }}
                    >
                      <div className="col-header-content">
                        <span className="col-header-name" onClick={(e) => { setColMenuAnchor(e.currentTarget as HTMLElement); setColMenuColumn(col) }}>
                          {col.name}
                          {isSorted && <span className="col-sort-indicator">{sortDirection === 'asc' ? ' ↑' : ' ↓'}</span>}
                        </span>
                        <div
                          className="col-resize-handle"
                          onMouseDown={(e) => handleResizeStart(e, col.id, w)}
                        />
                      </div>
                    </th>
                  )
                })}
                <th
                  className="add-col-header"
                  onClick={() => setAddColumnOpen(true)}
                  title="Add column"
                >
                  +
                </th>
              </tr>
            </thead>
            <Droppable droppableId={droppableId}>
              {(provided) => (
                <tbody ref={provided.innerRef} {...provided.droppableProps}>
                  {filteredRows.map((row, idx) => {
                    const rowId = row._rowId as number
                    const rowIndex = globalRowOffset + idx
                    const isRowSelected = selectedRows.has(rowId)

                    return (
                      <Draggable key={rowId} draggableId={String(rowId)} index={idx}>
                        {(dragProvided, dragSnapshot) => (
                          <tr
                            ref={dragProvided.innerRef}
                            {...dragProvided.draggableProps}
                            className={`${isRowSelected ? 'monday-row-selected' : ''} ${dragSnapshot.isDragging ? 'monday-row-dragging' : ''}`}
                          >
                            <td className="row-num-cell" style={{ '--group-color': groupColor } as React.CSSProperties}>
                              <div className="row-num-inner">
                                <span className="monday-drag-handle" {...dragProvided.dragHandleProps}>
                                  <DragIndicatorIcon sx={{ fontSize: 14, color: 'inherit' }} />
                                </span>
                                <Checkbox
                                  size="small"
                                  checked={isRowSelected}
                                  onClick={(e) => { e.stopPropagation(); toggleRowSelect(rowId, e.shiftKey) }}
                                  className="monday-row-checkbox"
                                  sx={{ padding: 0, '& .MuiSvgIcon-root': { fontSize: 16 } }}
                                />
                                <span className="monday-row-num">{rowIndex + 1}</span>
                              </div>
                            </td>
                            {columns.map(col => renderCellContent(row, col, rowIndex))}
                            <td style={{ width: 40, minWidth: 40, maxWidth: 40, borderBottom: `1px solid ${theme.palette.divider}` }}>
                              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                                <Tooltip title="Delete row">
                                  <IconButton
                                    size="small"
                                    onClick={async () => {
                                      const ok = await confirm({ title: 'Delete Row', message: 'Are you sure you want to delete this row?' })
                                      if (ok) deleteRow.mutate(rowId)
                                    }}
                                    aria-label="Delete row"
                                    sx={{
                                      opacity: 0,
                                      transition: 'opacity 0.15s',
                                      'tr:hover &': { opacity: 0.5 },
                                      '&:hover': { opacity: '1 !important', color: '#e2445c' },
                                      padding: '2px',
                                    }}
                                  >
                                    <DeleteOutlineIcon sx={{ fontSize: 14 }} />
                                  </IconButton>
                                </Tooltip>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Draggable>
                    )
                  })}
                  {provided.placeholder}
                  {filteredRows.length === 0 && (
                    <tr>
                      <td
                        colSpan={columns.length + 2}
                        style={{
                          textAlign: 'center',
                          padding: '16px',
                          color: theme.palette.text.secondary,
                          fontSize: 13,
                          borderBottom: `1px solid ${theme.palette.divider}`,
                        }}
                      >
                        {searchText ? 'No matching items' : 'No items in this group'}
                      </td>
                    </tr>
                  )}
                </tbody>
              )}
            </Droppable>
          </table>
        </div>

        {/* Add item row */}
        <div
          className="monday-add-item-row"
          style={{ '--group-color': groupColor } as React.CSSProperties}
          onClick={() => handleAddRowToGroup(groupId)}
        >
          <AddIcon className="add-icon" sx={{ fontSize: 16, opacity: 0.6 }} />
          <span>Add item</span>
        </div>
      </>
    )
  }

  /* ── Early returns ─────────────────────────────────────── */

  if (!id) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <Alert severity="error" sx={{ borderRadius: 2 }}>No spreadsheet ID provided</Alert>
      </Box>
    )
  }

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', flexDirection: 'column', gap: 2 }}>
        <CircularProgress size={36} sx={{ color: 'primary.main' }} />
        <Typography variant="body2" color="text.secondary">Loading spreadsheet...</Typography>
      </Box>
    )
  }

  if (error || !sheet) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <Alert severity="error" sx={{ borderRadius: 2 }}>Failed to load spreadsheet</Alert>
      </Box>
    )
  }

  /* ── Compute global row offset for each group ──────────── */
  let globalRowCounter = 0

  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: 'background.default', overflow: 'hidden' }}
      style={{
        '--monday-bg': theme.palette.background.default,
        '--monday-paper': theme.palette.background.paper,
        '--monday-text': theme.palette.text.primary,
        '--monday-text-secondary': theme.palette.text.secondary,
        '--monday-border': theme.palette.divider,
        '--monday-border-light': isDark ? alpha(theme.palette.divider, 0.5) : '#ecedf5',
        '--monday-primary': theme.palette.primary.main,
        '--monday-primary-dark': theme.palette.primary.dark,
        '--monday-hover': isDark ? alpha(theme.palette.common.white, 0.08) : '#f5f6f8',
        '--monday-disabled': theme.palette.action.disabled,
        '--monday-header-bg': isDark ? alpha(theme.palette.common.white, 0.05) : '#f5f6f8',
        '--monday-scrollbar': isDark ? alpha(theme.palette.common.white, 0.2) : '#c3c5cb',
      } as React.CSSProperties}
    >
      {/* ===== BOARD HEADER ===== */}
      <Box
        sx={{
          px: 3, pt: 1.5, pb: 0.5,
          bgcolor: 'background.paper',
          borderBottom: 1, borderColor: 'divider',
          display: 'flex',
          flexDirection: 'column',
          gap: 0.5,
          flexShrink: 0,
        }}
      >
        {/* Top row: Board name + presence */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {editingName ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <TextField
                value={sheetName}
                onChange={e => setSheetName(e.target.value)}
                size="small"
                autoFocus
                onBlur={handleSaveName}
                onKeyDown={e => e.key === 'Enter' && handleSaveName()}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    fontSize: 20,
                    fontWeight: 700,
                    py: 0,
                    '& fieldset': { borderColor: 'primary.main' },
                  },
                  minWidth: 260,
                }}
              />
              <IconButton size="small" onClick={handleSaveName} sx={{ color: 'primary.main' }} aria-label="Save name">
                <SaveIcon fontSize="small" />
              </IconButton>
            </Box>
          ) : (
            <Typography
              sx={{
                fontSize: 18,
                fontWeight: 700,
                color: 'text.primary',
                cursor: 'pointer',
                lineHeight: 1.3,
                '&:hover': { color: 'primary.main' },
              }}
              onClick={() => { setSheetName(sheet.name); setEditingName(true) }}
            >
              {sheet.name}
            </Typography>
          )}

          <Box sx={{ flex: 1 }} />

          {/* Presence indicators */}
          <PresenceBar users={connectedUsers} isConnected={isConnected} />
        </Box>

        {/* Bottom row: Action buttons */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, pb: 0.5 }}>
          <Button
            size="small"
            variant="contained"
            startIcon={<AddIcon sx={{ fontSize: '15px !important' }} />}
            onClick={handleAddRow}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              fontSize: 13,
              color: '#fff',
              bgcolor: 'primary.main',
              borderRadius: '6px',
              px: 1.5,
              height: 32,
              boxShadow: 'none',
              '&:hover': { bgcolor: 'primary.dark', boxShadow: 'none' },
            }}
          >
            New Item
          </Button>

          {searchOpen ? (
            <TextField
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              placeholder="Search..."
              size="small"
              autoFocus
              onBlur={() => { if (!searchText) setSearchOpen(false) }}
              onKeyDown={e => {
                if (e.key === 'Escape') { setSearchText(''); setSearchOpen(false) }
              }}
              sx={{
                width: 180,
                '& .MuiOutlinedInput-root': {
                  height: 32,
                  fontSize: 13,
                  borderRadius: '6px',
                },
              }}
              InputProps={{
                startAdornment: <SearchIcon sx={{ fontSize: 16, color: 'text.secondary', mr: 0.5 }} />,
              }}
            />
          ) : (
            <Tooltip title="Search">
              <IconButton size="small" onClick={() => setSearchOpen(true)} sx={{ color: 'text.secondary', width: 32, height: 32, '&:hover': { bgcolor: 'action.hover' } }} aria-label="Search">
                <SearchIcon sx={{ fontSize: 17 }} />
              </IconButton>
            </Tooltip>
          )}

          <Box sx={{ width: '1px', height: 18, bgcolor: 'divider', mx: 0.5 }} />

          <Tooltip title="Add Column">
            <IconButton
              size="small"
              onClick={() => setAddColumnOpen(true)}
              aria-label="Add column"
              sx={{ color: 'text.secondary', width: 32, height: 32, '&:hover': { bgcolor: 'action.hover', color: 'primary.main' } }}
            >
              <ViewColumnIcon sx={{ fontSize: 17 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="New Group">
            <IconButton
              size="small"
              onClick={handleAddGroup}
              aria-label="New group"
              sx={{ color: 'text.secondary', width: 32, height: 32, '&:hover': { bgcolor: 'action.hover', color: 'primary.main' } }}
            >
              <GroupWorkIcon sx={{ fontSize: 17 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title={selectedCellId ? 'Cell Comments' : 'Select a cell for comments'}>
            <span>
              <IconButton
                size="small"
                onClick={() => setCommentPanelOpen(true)}
                disabled={!selectedCellId}
                aria-label="Cell comments"
                sx={{ color: selectedCellId ? 'text.secondary' : 'action.disabled', width: 32, height: 32, '&:hover': { bgcolor: 'action.hover', color: 'primary.main' } }}
              >
                <ChatBubbleOutlineIcon sx={{ fontSize: 17 }} />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={collapsedGroups.size === (sheet?.groups?.length ?? 0) ? 'Expand All' : 'Collapse All'}>
            <IconButton
              size="small"
              onClick={toggleAllGroups}
              aria-label="Toggle all groups"
              sx={{ color: 'text.secondary', width: 32, height: 32, '&:hover': { bgcolor: 'action.hover', color: 'primary.main' } }}
            >
              {collapsedGroups.size === (sheet?.groups?.length ?? 0)
                ? <UnfoldMoreIcon sx={{ fontSize: 17 }} />
                : <UnfoldLessIcon sx={{ fontSize: 17 }} />
              }
            </IconButton>
          </Tooltip>

          <Box sx={{ width: '1px', height: 18, bgcolor: 'divider', mx: 0.5 }} />

          <Tooltip title="More options">
            <IconButton
              size="small"
              onClick={e => setMoreMenuAnchor(e.currentTarget)}
              aria-label="More options"
              sx={{ color: 'text.secondary', width: 32, height: 32, '&:hover': { bgcolor: 'action.hover' } }}
            >
              <MoreHorizIcon sx={{ fontSize: 17 }} />
            </IconButton>
          </Tooltip>

          {/* More options menu */}
          <Menu
            anchorEl={moreMenuAnchor}
            open={Boolean(moreMenuAnchor)}
            onClose={() => setMoreMenuAnchor(null)}
            PaperProps={{
              sx: { borderRadius: 2, minWidth: 180, boxShadow: '0 4px 16px rgba(0,0,0,0.12)' },
            }}
          >
            <MenuItem onClick={() => { setMoreMenuAnchor(null); handleOpenCondFormat() }}>
              <ListItemIcon><FormatPaintIcon fontSize="small" /></ListItemIcon>
              <ListItemText>Conditional Format</ListItemText>
            </MenuItem>
            <MenuItem onClick={() => { setMoreMenuAnchor(null); setShowFormulaBar(!showFormulaBar) }}>
              <ListItemIcon><FunctionsIcon fontSize="small" /></ListItemIcon>
              <ListItemText>{showFormulaBar ? 'Hide' : 'Show'} Formula Bar</ListItemText>
            </MenuItem>
            <Divider />
            <MenuItem onClick={() => { setMoreMenuAnchor(null); exportCSV() }}>
              <ListItemIcon><FileDownloadIcon fontSize="small" /></ListItemIcon>
              <ListItemText>Export CSV</ListItemText>
            </MenuItem>
          </Menu>

          {/* Bulk action bar */}
          {selectedRows.size > 0 && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 1, px: 1.5, py: 0.25, bgcolor: 'primary.main', borderRadius: '6px' }}>
              <Typography sx={{ fontSize: 12, fontWeight: 600, color: '#fff' }}>
                {selectedRows.size} selected
              </Typography>
              <Tooltip title="Delete selected">
                <IconButton size="small" onClick={deleteSelectedRows} sx={{ color: '#fff', '&:hover': { color: '#ffcdd2' } }}>
                  <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
              <Tooltip title="Duplicate selected">
                <IconButton
                  size="small"
                  onClick={() => { for (const rowId of selectedRows) { duplicateRow.mutate(rowId) } setSelectedRows(new Set()) }}
                  sx={{ color: '#fff', '&:hover': { color: '#c8e6c9' } }}
                >
                  <ContentCopyIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
            </Box>
          )}
        </Box>
      </Box>

      {/* ===== FORMULA BAR (togglable) ===== */}
      {showFormulaBar && (
        <FormulaBar
          cellValue={formulaBarValue}
          columnName={formulaBarCol}
          rowIndex={formulaBarRow}
          isFormula={formulaBarIsFormula}
          onSubmit={handleFormulaBarSubmit}
        />
      )}

      {/* ===== BOARD BODY — Grouped Sections ===== */}
      <DragDropContext onDragEnd={handleDragEnd}>
      <Box
        ref={boardBodyRef}
        className="monday-board-body"
        sx={{
          flex: 1,
          overflow: 'auto',
          px: 3,
          py: 2,
        }}
        tabIndex={0}
        onKeyDown={() => {}}
      >
        {/* Empty state when no columns exist */}
        {sheet.columns.length === 0 && (
          <Box
            sx={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', py: 10, gap: 2, bgcolor: 'background.paper',
              borderRadius: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)', mx: 'auto', maxWidth: 480,
            }}
          >
            <Box sx={{ width: 64, height: 64, borderRadius: '16px', bgcolor: 'action.hover', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ViewColumnIcon sx={{ fontSize: 32, color: 'text.secondary' }} />
            </Box>
            <Typography sx={{ fontSize: 18, fontWeight: 600, color: 'text.primary' }}>Set up your board</Typography>
            <Typography sx={{ fontSize: 14, color: 'text.secondary', textAlign: 'center', maxWidth: 320 }}>
              Add columns to define the structure of your spreadsheet, then start adding items.
            </Typography>
            <Button
              variant="contained"
              startIcon={<ViewColumnIcon />}
              onClick={() => setAddColumnOpen(true)}
              sx={{ bgcolor: 'primary.main', textTransform: 'none', fontWeight: 600, borderRadius: '8px', px: 3, mt: 1, '&:hover': { bgcolor: 'primary.dark' } }}
            >
              Add First Column
            </Button>
          </Box>
        )}

        {sheet.columns.length > 0 && groupedRows.map((section, idx) => {
          const groupId = section.group?.id
          const isCollapsed = groupId ? collapsedGroups.has(groupId) : false
          const groupColor = section.group?.color || MONDAY_COLORS[idx % MONDAY_COLORS.length]
          const sectionOffset = globalRowCounter
          globalRowCounter += section.rows.length

          return (
            <Box
              key={groupId ?? `ungrouped-${idx}`}
              className="monday-group-section"
              sx={{ mb: 3, borderRadius: '8px', overflow: 'visible', bgcolor: 'background.paper', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}
            >
              {section.group ? (
                <GroupHeader
                  group={section.group}
                  rowCount={section.rows.length}
                  isCollapsed={isCollapsed}
                  onToggleCollapse={() => groupId && toggleGroupCollapse(groupId)}
                  onRename={(name) => groupId && updateGroup.mutate({ groupId, name }, mutationErrorHandler)}
                  onDelete={async () => {
                    if (!groupId) return
                    const ok = await confirm({ title: 'Delete Group', message: 'This will ungroup all items in this group. Continue?' })
                    if (ok) deleteGroup.mutate(groupId, mutationErrorHandler)
                  }}
                  onAddRow={() => handleAddRowToGroup(groupId)}
                  onChangeColor={(color) => groupId && updateGroup.mutate({ groupId, color }, mutationErrorHandler)}
                />
              ) : groupedRows.length > 1 ? (
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    px: 2,
                    py: 1,
                    borderLeft: `6px solid #c4c4c4`,
                    bgcolor: isDark ? alpha(theme.palette.common.white, 0.03) : '#fafafa',
                    borderBottom: 1, borderColor: 'divider',
                  }}
                >
                  <Typography sx={{ fontSize: 15, fontWeight: 600, color: 'text.secondary' }}>
                    Ungrouped Items
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#fff',
                      bgcolor: 'text.disabled',
                      borderRadius: '10px',
                      px: 1,
                      py: 0.1,
                      lineHeight: '18px',
                    }}
                  >
                    {section.rows.length}
                  </Typography>
                </Box>
              ) : null}

              {!isCollapsed && renderGroupTable(section.rows, groupColor, groupId, sectionOffset)}
            </Box>
          )
        })}

        {/* Empty state — no items but columns exist */}
        {sheet.columns.length > 0 && groupedRows.length === 0 && (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              py: 8,
              gap: 2,
            }}
          >
            <Box
              sx={{
                width: 64, height: 64, borderRadius: '16px', bgcolor: 'action.hover',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <GroupWorkIcon sx={{ fontSize: 32, color: 'text.secondary' }} />
            </Box>
            <Typography sx={{ fontSize: 16, fontWeight: 600, color: 'text.primary' }}>
              No items yet
            </Typography>
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
              Add a new group or item to get started
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
              <Button
                size="small"
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleAddRow}
                sx={{
                  bgcolor: 'primary.main', textTransform: 'none', fontWeight: 600,
                  borderRadius: '8px', '&:hover': { bgcolor: 'primary.dark' },
                }}
              >
                New Item
              </Button>
              <Button
                size="small"
                variant="outlined"
                startIcon={<GroupWorkIcon />}
                onClick={handleAddGroup}
                sx={{
                  textTransform: 'none', fontWeight: 600,
                  borderRadius: '8px', borderColor: 'divider', color: 'text.primary',
                  '&:hover': { borderColor: 'primary.main', color: 'primary.main' },
                }}
              >
                New Group
              </Button>
            </Box>
          </Box>
        )}
      </Box>
      </DragDropContext>

      {/* ===== DIALOGS & PANELS ===== */}
      <ColumnHeaderMenu
        anchorEl={colMenuAnchor}
        open={Boolean(colMenuAnchor)}
        onClose={() => { setColMenuAnchor(null); setColMenuColumn(null) }}
        columnName={colMenuColumn?.name || ''}
        onRename={(name) => {
          if (colMenuColumn) updateColumn.mutate({ colId: colMenuColumn.id, name })
          setColMenuAnchor(null); setColMenuColumn(null)
        }}
        onDelete={async () => {
          if (!colMenuColumn) return
          const ok = await confirm({ title: `Delete column "${colMenuColumn.name}"?`, message: 'This action cannot be undone.' })
          if (ok) deleteColumn.mutate(colMenuColumn.id)
          setColMenuAnchor(null); setColMenuColumn(null)
        }}
        onSortAsc={() => {
          if (colMenuColumn) { setSortColumn(colMenuColumn.id); setSortDirection('asc') }
          setColMenuAnchor(null); setColMenuColumn(null)
        }}
        onSortDesc={() => {
          if (colMenuColumn) { setSortColumn(colMenuColumn.id); setSortDirection('desc') }
          setColMenuAnchor(null); setColMenuColumn(null)
        }}
        onConditionalFormat={() => {
          if (colMenuColumn) {
            setCondFormatColumn(colMenuColumn)
            setCondFormatOpen(true)
          }
          setColMenuAnchor(null); setColMenuColumn(null)
        }}
      />
      <AddColumnDialog
        open={addColumnOpen}
        onClose={() => setAddColumnOpen(false)}
        onSave={handleAddColumn}
      />

      <CommentPanel
        open={commentPanelOpen}
        onClose={() => setCommentPanelOpen(false)}
        sheetId={id}
        cellId={selectedCellId}
        cellLabel={selectedCellLabel}
      />

      <ConditionalFormatDialog
        open={condFormatOpen}
        onClose={() => setCondFormatOpen(false)}
        column={condFormatColumn}
        existingRules={condFormatRules}
        onSave={handleSaveCondFormat}
      />

      {/* Error/success snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
          sx={{ borderRadius: 2 }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
      {ConfirmDialogComponent}
    </Box>
  )
}

export default SpreadsheetView
