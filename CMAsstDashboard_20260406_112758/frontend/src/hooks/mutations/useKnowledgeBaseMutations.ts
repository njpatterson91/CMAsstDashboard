import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../services/api'
import type { CreateKBArticleData, UpdateKBArticleData, CreateKBCategoryData, CreateKBTagData } from '../../types'

const KB_KEYS = ['kb-articles', 'kb-search']

function useInvalidateKB() {
  const qc = useQueryClient()
  return () => KB_KEYS.forEach((k) => qc.invalidateQueries({ queryKey: [k] }))
}

// ── Articles ──────────────────────────────────────────────────

export const useCreateKBArticle = () => {
  const invalidate = useInvalidateKB()
  return useMutation({
    mutationFn: async (data: CreateKBArticleData) => {
      const response = await apiClient.createKBArticle(data)
      return response.data
    },
    onSuccess: invalidate,
  })
}

export const useUpdateKBArticle = () => {
  const invalidate = useInvalidateKB()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateKBArticleData & { id: number }) => {
      const response = await apiClient.updateKBArticle(id, data)
      return response.data
    },
    onSuccess: (data) => {
      invalidate()
      qc.invalidateQueries({ queryKey: ['kb-articles', data.id] })
      qc.invalidateQueries({ queryKey: ['kb-articles', data.slug] })
    },
  })
}

export const useDeleteKBArticle = () => {
  const invalidate = useInvalidateKB()
  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.deleteKBArticle(id)
      return id
    },
    onSuccess: invalidate,
  })
}

export const usePublishKBArticle = () => {
  const invalidate = useInvalidateKB()
  return useMutation({
    mutationFn: async (id: number) => {
      const response = await apiClient.publishKBArticle(id)
      return response.data
    },
    onSuccess: invalidate,
  })
}

export const useArchiveKBArticle = () => {
  const invalidate = useInvalidateKB()
  return useMutation({
    mutationFn: async (id: number) => {
      const response = await apiClient.archiveKBArticle(id)
      return response.data
    },
    onSuccess: invalidate,
  })
}

// ── Categories ────────────────────────────────────────────────

export const useCreateKBCategory = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateKBCategoryData) => {
      const response = await apiClient.createKBCategory(data)
      return response.data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kb-categories'] }),
  })
}

export const useDeleteKBCategory = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.deleteKBCategory(id)
      return id
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kb-categories'] }),
  })
}

// ── Tags ──────────────────────────────────────────────────────

export const useCreateKBTag = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateKBTagData) => {
      const response = await apiClient.createKBTag(data)
      return response.data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kb-tags'] }),
  })
}

export const useDeleteKBTag = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.deleteKBTag(id)
      return id
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kb-tags'] }),
  })
}

// ── Admin ─────────────────────────────────────────────────────

export const useReindexKB = () => {
  return useMutation({
    mutationFn: async () => {
      const response = await apiClient.reindexKB()
      return response.data
    },
  })
}
