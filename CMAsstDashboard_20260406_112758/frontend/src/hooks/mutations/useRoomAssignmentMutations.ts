import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../services/api'
import type { CreateRoomAssignmentData, UpdateRoomAssignmentData } from '../../types'

export const useCreateRoomAssignment = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateRoomAssignmentData) => {
      const response = await apiClient.createRoomAssignment(data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['room-assignments'] })
      queryClient.invalidateQueries({ queryKey: ['dorm-occupancy'] })
    },
  })
}

export const useUpdateRoomAssignment = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateRoomAssignmentData) => {
      const response = await apiClient.updateRoomAssignment(id, data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['room-assignments'] })
      queryClient.invalidateQueries({ queryKey: ['dorm-occupancy'] })
    },
  })
}

export const useDeleteRoomAssignment = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.deleteRoomAssignment(id)
      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['room-assignments'] })
      queryClient.invalidateQueries({ queryKey: ['dorm-occupancy'] })
    },
  })
}
