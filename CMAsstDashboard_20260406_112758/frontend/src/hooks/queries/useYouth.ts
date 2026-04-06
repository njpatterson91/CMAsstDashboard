import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../services/api'
import type { Youth } from '../../types'

export const useYouth = (includeDismissed: boolean = false) => {
  return useQuery({
    queryKey: ['youth', includeDismissed],
    queryFn: async () => {
      const response = await apiClient.get('/youth/', {
        params: { include_dismissed: includeDismissed }
      })
      return response.data as Youth[]
    },
  })
}

export const useYouthById = (id: number) => {
  return useQuery({
    queryKey: ['youth', id],
    queryFn: async () => {
      const response = await apiClient.get(`/youth/${id}`)
      return response.data as Youth
    },
    enabled: id > 0,
  })
}
