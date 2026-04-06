import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../services/api'
import type {
  CreateSpreadsheetData, UpdateSpreadsheetData,
  CreateColumnData, UpdateColumnData,
  CreateGroupData, UpdateGroupData,
  CreateRowData, CellUpdateData, BulkCellUpdateData,
  CreateCommentData, ReorderData,
} from '../../types'

// ── Sheet CRUD ───────────────────────────────────────────────

export const useCreateSpreadsheet = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateSpreadsheetData) => {
      const res = await apiClient.createSpreadsheet(data)
      return res.data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheets'] }) },
  })
}

export const useUpdateSpreadsheet = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateSpreadsheetData & { id: number }) => {
      const res = await apiClient.updateSpreadsheet(id, data)
      return res.data
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['spreadsheets'] })
      qc.invalidateQueries({ queryKey: ['spreadsheet', vars.id] })
    },
  })
}

export const useDeleteSpreadsheet = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.deleteSpreadsheet(id)
      return id
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheets'] }) },
  })
}

// ── Column CRUD ──────────────────────────────────────────────

export const useCreateColumn = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateColumnData) => {
      const res = await apiClient.createSpreadsheetColumn(sheetId, data)
      return res.data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheet', sheetId] }) },
  })
}

export const useUpdateColumn = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ colId, ...data }: UpdateColumnData & { colId: number }) => {
      const res = await apiClient.updateSpreadsheetColumn(sheetId, colId, data)
      return res.data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheet', sheetId] }) },
  })
}

export const useDeleteColumn = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (colId: number) => {
      await apiClient.deleteSpreadsheetColumn(sheetId, colId)
      return colId
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheet', sheetId] }) },
  })
}

export const useReorderColumns = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: ReorderData) => {
      await apiClient.reorderColumns(sheetId, data)
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheet', sheetId] }) },
  })
}

// ── Group CRUD ───────────────────────────────────────────────

export const useCreateGroup = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateGroupData) => {
      const res = await apiClient.createSpreadsheetGroup(sheetId, data)
      return res.data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheet', sheetId] }) },
  })
}

export const useUpdateGroup = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ groupId, ...data }: UpdateGroupData & { groupId: number }) => {
      const res = await apiClient.updateSpreadsheetGroup(sheetId, groupId, data)
      return res.data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheet', sheetId] }) },
  })
}

export const useDeleteGroup = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (groupId: number) => {
      await apiClient.deleteSpreadsheetGroup(sheetId, groupId)
      return groupId
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheet', sheetId] }) },
  })
}

// ── Row CRUD ─────────────────────────────────────────────────

export const useCreateRow = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateRowData) => {
      const res = await apiClient.createSpreadsheetRow(sheetId, data)
      return res.data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheet', sheetId] }) },
  })
}

export const useDeleteRow = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (rowId: number) => {
      await apiClient.deleteSpreadsheetRow(sheetId, rowId)
      return rowId
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheet', sheetId] }) },
  })
}

export const useUpdateRow = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ rowId, ...data }: { rowId: number; group_id?: number | null; position?: number }) => {
      const res = await apiClient.updateSpreadsheetRow(sheetId, rowId, data)
      return res.data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheet', sheetId] }) },
  })
}

export const useDuplicateRow = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (rowId: number) => {
      const res = await apiClient.duplicateSpreadsheetRow(sheetId, rowId)
      return res.data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheet', sheetId] }) },
  })
}

export const useReorderRows = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: ReorderData) => {
      await apiClient.reorderRows(sheetId, data)
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheet', sheetId] }) },
  })
}

// ── Cell updates ─────────────────────────────────────────────

export const useUpdateCell = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CellUpdateData) => {
      const res = await apiClient.updateCell(sheetId, data)
      return res.data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheet', sheetId] }) },
  })
}

export const useBulkUpdateCells = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: BulkCellUpdateData) => {
      const res = await apiClient.bulkUpdateCells(sheetId, data)
      return res.data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spreadsheet', sheetId] }) },
  })
}

// ── Comment CRUD ─────────────────────────────────────────────

export const useCreateComment = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ cellId, ...data }: CreateCommentData & { cellId: number }) => {
      const res = await apiClient.createCellComment(sheetId, cellId, data)
      return res.data
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['cell-comments', sheetId, vars.cellId] })
    },
  })
}

export const useUpdateComment = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ commentId, ...data }: CreateCommentData & { commentId: number }) => {
      const res = await apiClient.updateCellComment(sheetId, commentId, data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cell-comments'] })
    },
  })
}

export const useDeleteComment = (sheetId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (commentId: number) => {
      await apiClient.deleteCellComment(sheetId, commentId)
      return commentId
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cell-comments'] })
    },
  })
}
