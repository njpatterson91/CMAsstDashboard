import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../services/api'
import type { CreateVisitationData, UpdateVisitationData } from '../../types'

export const useCreateVisitation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateVisitationData) => {
      const response = await apiClient.createVisitation(data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['visitations'] })
    },
  })
}

export const useUpdateVisitation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateVisitationData) => {
      const response = await apiClient.updateVisitation(id, data)
      return response.data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['visitations'] })
      queryClient.invalidateQueries({ queryKey: ['visitations', data.id] })
    },
  })
}

export const useDeleteVisitation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.deleteVisitation(id)
      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['visitations'] })
    },
  })
}
