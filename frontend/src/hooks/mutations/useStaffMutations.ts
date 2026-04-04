import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../services/api'
import type {
  CreateStaffData, UpdateStaffData,
  CreateJSWData, UpdateJSWData,
  CreateContractorData, UpdateContractorData,
} from '../../types'

// ── Staff ──────────────────────────────────────────────

export const useCreateStaff = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateStaffData) => {
      const response = await apiClient.createStaff(data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff'] })
    },
  })
}

export const useUpdateStaff = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateStaffData) => {
      const response = await apiClient.updateStaff(id, data)
      return response.data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['staff'] })
      queryClient.invalidateQueries({ queryKey: ['staff', data.id] })
    },
  })
}

export const useDeleteStaff = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.deleteStaff(id)
      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff'] })
    },
  })
}

// ── JSW ────────────────────────────────────────────────

export const useCreateJSW = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateJSWData) => {
      const response = await apiClient.createJSW(data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jsw'] })
      queryClient.invalidateQueries({ queryKey: ['staff'] })
    },
  })
}

export const useUpdateJSW = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateJSWData) => {
      const response = await apiClient.updateJSW(id, data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jsw'] })
      queryClient.invalidateQueries({ queryKey: ['staff'] })
    },
  })
}

export const useDeleteJSW = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.deleteJSW(id)
      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jsw'] })
      queryClient.invalidateQueries({ queryKey: ['staff'] })
    },
  })
}

// ── Contractors ────────────────────────────────────────

export const useCreateContractor = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateContractorData) => {
      const response = await apiClient.createContractor(data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contractors'] })
      queryClient.invalidateQueries({ queryKey: ['staff'] })
    },
  })
}

export const useUpdateContractor = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateContractorData) => {
      const response = await apiClient.updateContractor(id, data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contractors'] })
      queryClient.invalidateQueries({ queryKey: ['staff'] })
    },
  })
}

export const useDeleteContractor = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.deleteContractor(id)
      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contractors'] })
      queryClient.invalidateQueries({ queryKey: ['staff'] })
    },
  })
}
