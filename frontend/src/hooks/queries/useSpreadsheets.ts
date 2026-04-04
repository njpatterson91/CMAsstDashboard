import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../services/api'

export const useSpreadsheets = () => {
  return useQuery({
    queryKey: ['spreadsheets'],
    queryFn: async () => {
      const response = await apiClient.listSpreadsheets()
      return response.data
    },
  })
}

export const useSpreadsheet = (id: number) => {
  return useQuery({
    queryKey: ['spreadsheet', id],
    queryFn: async () => {
      const response = await apiClient.getSpreadsheet(id)
      return response.data
    },
    enabled: id > 0,
  })
}

export const useCellComments = (sheetId: number, cellId: number) => {
  return useQuery({
    queryKey: ['cell-comments', sheetId, cellId],
    queryFn: async () => {
      const response = await apiClient.listCellComments(sheetId, cellId)
      return response.data
    },
    enabled: cellId > 0 && sheetId > 0,
  })
}
