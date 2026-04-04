import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../services/api'
import type { SIR } from '../../types'

export const useSIRs = (params?: Record<string, string | number | boolean>) => {
  return useQuery({
    queryKey: ['sirs', params],
    queryFn: async () => {
      const response = await apiClient.listSIRs(params)
      return response.data
    },
  })
}

export const useSIRById = (id: number) => {
  return useQuery({
    queryKey: ['sirs', id],
    queryFn: async () => {
      const response = await apiClient.get<SIR>(`/sirs/${id}`)
      return response.data
    },
    enabled: id > 0,
  })
}
