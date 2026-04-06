import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../services/api'
import type { Staff } from '../../types'

export const useStaff = () => {
  return useQuery({
    queryKey: ['staff'],
    queryFn: async () => {
      const response = await apiClient.listStaff()
      return response.data
    },
  })
}

export const useStaffById = (id: number) => {
  return useQuery({
    queryKey: ['staff', id],
    queryFn: async () => {
      const response = await apiClient.get<Staff>(`/staff/${id}`)
      return response.data
    },
    enabled: id > 0,
  })
}

export const useJSWList = () => {
  return useQuery({
    queryKey: ['jsw'],
    queryFn: async () => {
      const response = await apiClient.listJSW()
      return response.data
    },
  })
}

export const useContractors = () => {
  return useQuery({
    queryKey: ['contractors'],
    queryFn: async () => {
      const response = await apiClient.listContractors()
      return response.data
    },
  })
}
