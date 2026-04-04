import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import {
  Box, Typography, Button, IconButton, CircularProgress, Alert,
  TextField, Tooltip, Menu, MenuItem, ListItemIcon, ListItemText,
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
import { useTheme as useMuiTheme, alpha } from '@mui/material/styles'

import { useQueryClient } from '@tanstack/react-query'
import { useSpreadsheet } from '../hooks/queries/useSpreadsheets'
import { useStaff } from '../hooks/queries/useStaff'
import {
  useUpdateSpreadsheet,
  useCreateColumn, useUpdateColumn,
  useCreateGroup, useUpdateGroup, useDeleteGroup,
  useCreateRow, useDeleteRow,
  useUpdateCell,
} from '../hooks/mutations/useSpreadsheetMutations'
import { useSpreadsheetWS } from '../hooks/useSpreadsheetWS'

import PresenceBar from '../components/spreadsheet/PresenceBar'
import AddColumnDialog from '../components/spreadsheet/AddColumnDialog'
import GroupHeader from '../components/spreadsheet/GroupHeader'
import CommentPanel from '../components/spreadsheet/CommentPanel'
import FormulaBar from '../components/spreadsheet/FormulaBar'
import ConditionalFormatDialog from '../components/spreadsheet/ConditionalFormatDialog'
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

  const updateSheet = useUpdateSpreadsheet()
  const createColumn = useCreateColumn(id)
  const updateColumn = useUpdateColumn(id)
  const createGroup = useCreateGroup(id)
  const updateGroup = useUpdateGroup(id)
  const deleteGroup = useDeleteGroup(id)
  const createRow = useCreateRow(id)
  const deleteRow = useDeleteRow(id)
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

  // Refs
  const editInputRef = useRef<HTMLInputElement>(null)
  const dateInputRef = useRef<HTMLInputElement>(null)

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

  const handleCellClick = useCallback((rowId: number, columnId: number, rowIndex: number) => {
    if (!sheet) return
    const row = allRowData.find(r => r._rowId === rowId)
    if (!row) return
    const col = sheet.columns.find(c => c.id === columnId)
    if (!col) return

    // Select cell
    setSelectedCell({ rowId, columnId })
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
  }, [sheet, allRowData])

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

  /** Commit the current inline edit */
  const commitEdit = useCallback(() => {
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
    if (editingCell) {
      sendCellBlur(editingCell.rowId, editingCell.columnId)
    }
    setEditingCell(null)
    setEditValue('')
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

  const handleAddColumn = (data: CreateColumnData) => {
    createColumn.mutate(data)
  }

  const handleAddRowToGroup = (groupId?: number) => {
    createRow.mutate({ group_id: groupId })
  }

  const handleAddRow = () => {
    const groupId = sheet?.groups?.[0]?.id ?? undefined
    handleAddRowToGroup(groupId)
  }

  const handleAddGroup = () => {
    createGroup.mutate({ name: 'New Group' })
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
          {/* Popover */}
          {isPopoverOpen && (
            <>
              <div className="monday-popover-backdrop" onClick={() => setPopoverCell(null)} />
              <div className="monday-cell-popover">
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
              <div className="monday-popover-backdrop" onClick={() => setPopoverCell(null)} />
              <div className="monday-cell-popover">
                {staffList.map(s => {
                  const name = `${s.first_name} ${s.last_name}`
                  const ini = name.split(' ').map(w => w.charAt(0)).slice(0, 2).join('').toUpperCase()
                  return (
                    <div
                      key={s.id}
                      className="popover-item"
                      onClick={(e) => { e.stopPropagation(); handlePopoverSelect(s.id) }}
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
                    onClick={(e) => { e.stopPropagation(); handlePopoverSelect(null) }}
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
    const filteredRows = searchText
      ? rows.filter(r => rowMatchesSearch(r, columns, searchText, staffList))
      : rows

    return (
      <>
        <div className="monday-table-scroll">
          <table className="monday-table" style={{ '--group-color': groupColor } as React.CSSProperties}>
            <thead>
              <tr>
                <th className="row-num-header" style={{ borderLeft: `6px solid ${groupColor}` }}>#</th>
                {columns.map(col => (
                  <th
                    key={col.id}
                    className="col-header"
                    style={{ width: col.width || 150, minWidth: 80 }}
                  >
                    {col.name}
                    <div className="col-resize-handle" />
                  </th>
                ))}
                <th
                  className="add-col-header"
                  onClick={() => setAddColumnOpen(true)}
                  title="Add column"
                >
                  +
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, idx) => {
                const rowId = row._rowId as number
                const rowIndex = globalRowOffset + idx

                return (
                  <tr key={rowId}>
                    <td className="row-num-cell" style={{ '--group-color': groupColor } as React.CSSProperties}>
                      <span className="monday-row-num">{rowIndex + 1}</span>
                    </td>
                    {columns.map(col => renderCellContent(row, col, rowIndex))}
                    <td style={{ width: 40, minWidth: 40, maxWidth: 40, borderBottom: `1px solid ${theme.palette.divider}` }}>
                      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                        <Tooltip title="Delete row">
                          <IconButton
                            size="small"
                            onClick={() => deleteRow.mutate(rowId)}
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
                )
              })}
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
          </Menu>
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
      <Box
        className="monday-board-body"
        sx={{
          flex: 1,
          overflow: 'auto',
          px: 3,
          py: 2,
        }}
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
                  onRename={(name) => groupId && updateGroup.mutate({ groupId, name })}
                  onDelete={() => groupId && deleteGroup.mutate(groupId)}
                  onAddRow={() => handleAddRowToGroup(groupId)}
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

      {/* ===== DIALOGS & PANELS ===== */}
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
    </Box>
  )
}

export default SpreadsheetView
