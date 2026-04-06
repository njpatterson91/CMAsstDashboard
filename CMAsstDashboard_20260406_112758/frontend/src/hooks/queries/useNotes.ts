import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../services/api'
import type { Note } from '../../types'

export const useNotes = (params?: Record<string, string | number | boolean | undefined>) => {
  const cleanParams = params
    ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined)) as Record<string, string | number | boolean>
    : undefined
  return useQuery({
    queryKey: cleanParams ? ['notes', cleanParams] : ['notes'],
    queryFn: async () => {
      const response = await apiClient.listNotes(cleanParams)
      return response.data as Note[]
    },
  })
}

export const useNoteById = (id: number) => {
  return useQuery({
    queryKey: ['notes', id],
    queryFn: async () => {
      const response = await apiClient.getNote(id)
      return response.data as Note
    },
    enabled: id > 0,
  })
}
