// ============================================================
// Spreadsheet Types — Collaborative Spreadsheet Feature
// ============================================================

export type ColumnType = 'text' | 'number' | 'date' | 'dropdown' | 'person' | 'status' | 'formula'

/** Configuration stored as JSON in SpreadsheetColumn.config */
export interface ColumnConfig {
  // Dropdown / Status
  options?: { label: string; color?: string }[]
  // Formula
  formula?: string
  // Conditional formatting
  conditionalFormatting?: ConditionalFormattingRule[]
  // Number format
  numberFormat?: 'plain' | 'currency' | 'percent'
  // Date format
  dateFormat?: string
}

export interface ConditionalFormattingRule {
  condition: 'equals' | 'notEquals' | 'greaterThan' | 'lessThan' | 'contains' | 'isEmpty' | 'isNotEmpty'
  value?: string | number
  bgColor?: string
  textColor?: string
}

// ---- API Response Types ----

export interface Spreadsheet {
  id: number
  name: string
  description: string | null
  created_by_id: number | null
  created_at: string
  updated_at: string
}

export interface SpreadsheetColumn {
  id: number
  spreadsheet_id: number
  name: string
  column_type: ColumnType
  position: number
  width: number
  config: string | null  // JSON string of ColumnConfig
}

export interface SpreadsheetGroup {
  id: number
  spreadsheet_id: number
  name: string
  position: number
  color: string
  is_collapsed: boolean
}

export interface SpreadsheetRow {
  id: number
  spreadsheet_id: number
  group_id: number | null
  parent_row_id: number | null
  position: number
  created_by_id: number | null
  created_at: string
}

export interface SpreadsheetCell {
  id: number
  row_id: number
  column_id: number
  value_text: string | null
  value_number: number | null
  value_date: string | null
  computed_value: string | null
  updated_by_id: number | null
  updated_at: string | null
}

export interface CellComment {
  id: number
  cell_id: number
  user_id: number
  content: string
  created_at: string
  updated_at: string
  user_name: string | null
}

export interface RowWithCells extends SpreadsheetRow {
  cells: SpreadsheetCell[]
}

export interface SpreadsheetDetail extends Spreadsheet {
  columns: SpreadsheetColumn[]
  groups: SpreadsheetGroup[]
  rows: RowWithCells[]
}

// ---- Create/Update Types ----

export interface CreateSpreadsheetData {
  name: string
  description?: string
}

export interface UpdateSpreadsheetData {
  name?: string
  description?: string
}

export interface CreateColumnData {
  name: string
  column_type: ColumnType
  width?: number
  config?: string
  position?: number
}

export interface UpdateColumnData {
  name?: string
  column_type?: ColumnType
  width?: number
  config?: string
  position?: number
}

export interface CreateGroupData {
  name?: string
  color?: string
  is_collapsed?: boolean
  position?: number
}

export interface UpdateGroupData {
  name?: string
  color?: string
  is_collapsed?: boolean
  position?: number
}

export interface CreateRowData {
  group_id?: number
  parent_row_id?: number
  position?: number
}

export interface CellUpdateData {
  row_id: number
  column_id: number
  value_text?: string | null
  value_number?: number | null
  value_date?: string | null
}

export interface BulkCellUpdateData {
  updates: CellUpdateData[]
}

export interface CreateCommentData {
  content: string
}

export interface ReorderData {
  ordered_ids: number[]
}

// ---- WebSocket message types ----

export interface WSPresenceUser {
  user_id: number
  username: string
  display_name: string
  editing_cell?: { row_id: number; column_id: number } | null
}

export type WSMessageType =
  | 'cell_update'
  | 'cell_updated'
  | 'cell_focus'
  | 'cell_focused'
  | 'cell_blur'
  | 'cell_blurred'
  | 'row_added'
  | 'row_deleted'
  | 'column_added'
  | 'column_deleted'
  | 'group_added'
  | 'group_deleted'
  | 'presence'
  | 'user_joined'
  | 'user_left'
  | 'cursor_move'

export interface WSMessage {
  type: WSMessageType
  data: Record<string, unknown>
}

// ---- Row data shape (used by custom table) ----
export interface SpreadsheetRowData {
  _rowId: number
  _groupId: number | null
  _parentRowId: number | null
  _position: number
  [columnId: string]: unknown  // cell values keyed by `col_${column_id}`
}
