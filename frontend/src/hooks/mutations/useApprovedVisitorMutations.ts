import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../services/api'
import type { CreateApprovedVisitorData, UpdateApprovedVisitorData } from '../../types'

export const useCreateApprovedVisitor = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateApprovedVisitorData) => {
      const response = await apiClient.createApprovedVisitor(data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approved-visitors'] })
    },
  })
}

export const useUpdateApprovedVisitor = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateApprovedVisitorData) => {
      const response = await apiClient.updateApprovedVisitor(id, data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approved-visitors'] })
    },
  })
}

export const useDeleteApprovedVisitor = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.deleteApprovedVisitor(id)
      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approved-visitors'] })
    },
  })
}
