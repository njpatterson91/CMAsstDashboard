import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../services/api'
import type { CreateWriteupData, UpdateWriteupData } from '../../types'

export const useCreateWriteup = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreateWriteupData) => {
      const response = await apiClient.createWriteup(data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['writeups'] })
    },
  })
}

export const useUpdateWriteup = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateWriteupData) => {
      const response = await apiClient.updateWriteup(id, data)
      return response.data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['writeups'] })
      queryClient.invalidateQueries({ queryKey: ['writeups', data.id] })
    },
  })
}

export const useDeleteWriteup = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.deleteWriteup(id)
      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['writeups'] })
    },
  })
}

export const useUpdateWriteupStatus = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const response = await apiClient.updateWriteup(id, { status } as Partial<CreateWriteupData>)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['writeups'] })
    },
  })
}
