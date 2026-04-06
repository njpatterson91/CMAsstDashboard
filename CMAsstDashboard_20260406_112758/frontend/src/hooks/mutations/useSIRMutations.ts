import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../services/api'
import type { CreateSIRData, UpdateSIRData } from '../../types'

export const useCreateSIR = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateSIRData) => {
      const response = await apiClient.createSIR(data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sirs'] })
    },
  })
}

export const useUpdateSIR = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateSIRData) => {
      const response = await apiClient.updateSIR(id, data)
      return response.data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['sirs'] })
      queryClient.invalidateQueries({ queryKey: ['sirs', data.id] })
    },
  })
}

export const useDeleteSIR = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.deleteSIR(id)
      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sirs'] })
    },
  })
}
