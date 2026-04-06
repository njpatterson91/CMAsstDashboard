import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../services/api'

export const useRoomAssignments = (params?: Record<string, string | number | boolean>) => {
  return useQuery({
    queryKey: ['room-assignments', params],
    queryFn: async () => {
      const response = await apiClient.listRoomAssignments(params)
      return response.data
    },
  })
}

export const useDormOccupancy = () => {
  return useQuery({
    queryKey: ['dorm-occupancy'],
    queryFn: async () => {
      const response = await apiClient.getDormOccupancy()
      return response.data
    },
  })
}

export const useDormDetail = (dorm: string) => {
  return useQuery({
    queryKey: ['dorm-detail', dorm],
    queryFn: async () => {
      const response = await apiClient.getDormDetail(dorm)
      return response.data
    },
    enabled: !!dorm,
  })
}

export const useRoomAssignmentHistory = (youthId: number) => {
  return useQuery({
    queryKey: ['room-assignment-history', youthId],
    queryFn: async () => {
      const response = await apiClient.getRoomAssignmentHistory(youthId)
      return response.data
    },
    enabled: youthId > 0,
  })
}
