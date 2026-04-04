import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../services/api'
import type { CreateYouthData, UpdateYouthData } from '../../types'

export const useCreateYouth = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreateYouthData) => {
      const response = await apiClient.createYouth(data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['youth'] })
    },
  })
}

export const useUpdateYouth = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateYouthData) => {
      const response = await apiClient.updateYouth(id, data)
      return response.data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['youth'] })
      queryClient.invalidateQueries({ queryKey: ['youth', data.id] })
    },
  })
}

export const useDeleteYouth = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.deleteYouth(id)
      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['youth'] })
    },
  })
}
