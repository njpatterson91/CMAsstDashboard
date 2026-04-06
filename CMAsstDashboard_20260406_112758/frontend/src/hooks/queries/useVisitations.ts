import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../services/api'
import type { Visitation } from '../../types'

export const useVisitations = () => {
  return useQuery({
    queryKey: ['visitations'],
    queryFn: async () => {
      const response = await apiClient.listVisitations()
      return response.data
    },
  })
}

export const useVisitationById = (id: number) => {
  return useQuery({
    queryKey: ['visitations', id],
    queryFn: async () => {
      const response = await apiClient.get<Visitation>(`/visitations/${id}`)
      return response.data
    },
    enabled: id > 0,
  })
}

export const useApprovedVisitors = (params?: Record<string, string | number | boolean>) => {
  return useQuery({
    queryKey: ['approved-visitors', params],
    queryFn: async () => {
      const response = await apiClient.listApprovedVisitors(params)
      return response.data
    },
  })
}

export const usePendingVisitations = () => {
  return useQuery({
    queryKey: ['pending-visitations'],
    queryFn: async () => {
      const response = await apiClient.get<Visitation[]>('/visitations/pending/')
      return response.data
    },
  })
}
