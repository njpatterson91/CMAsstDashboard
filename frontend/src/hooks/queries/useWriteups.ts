import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../services/api'

export const useWriteupStatusCounts = () => {
  return useQuery({
    queryKey: ['writeups', 'status-counts'],
    queryFn: async () => {
      const response = await apiClient.getWriteupStatusCounts()
      return response.data
    },
  })
}

export const useWriteups = (params?: Record<string, string | number | boolean | undefined>) => {
  const cleanParams = params
    ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined)) as Record<string, string | number | boolean>
    : undefined
  return useQuery({
    queryKey: cleanParams ? ['writeups', cleanParams] : ['writeups'],
    queryFn: async () => {
      const response = await apiClient.listWriteups(cleanParams)
      return response.data
    },
  })
}

export const useWriteupById = (id: number) => {
  return useQuery({
    queryKey: ['writeups', id],
    queryFn: async () => {
      const response = await apiClient.getWriteup(id)
      return response.data
    },
    enabled: id > 0,
  })
}

export const useOffenseCategories = () => {
  return useQuery({
    queryKey: ['offense-categories'],
    queryFn: async () => {
      const response = await apiClient.getOffenseCategories()
      return response.data
    },
  })
}

export const useResidentResponses = () => {
  return useQuery({
    queryKey: ['resident-responses'],
    queryFn: async () => {
      const response = await apiClient.getResidentResponses()
      return response.data
    },
  })
}

export const useBoardOutcomes = () => {
  return useQuery({
    queryKey: ['board-outcomes'],
    queryFn: async () => {
      const response = await apiClient.getBoardOutcomes()
      return response.data
    },
  })
}
