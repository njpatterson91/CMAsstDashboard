import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../services/api'
import type { KBArticle, KBArticleListResponse, KBCategory, KBTag, KBSearchResponse } from '../../types'

export const useKBArticles = (params?: Record<string, string | number | boolean | undefined>) => {
  const cleanParams = params
    ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')) as Record<string, string | number | boolean>
    : undefined
  return useQuery({
    queryKey: cleanParams ? ['kb-articles', cleanParams] : ['kb-articles'],
    queryFn: async () => {
      const response = await apiClient.listKBArticles(cleanParams)
      return response.data as KBArticleListResponse
    },
  })
}

export const useKBArticle = (identifier: string | number) => {
  return useQuery({
    queryKey: ['kb-articles', identifier],
    queryFn: async () => {
      const response = await apiClient.getKBArticle(identifier)
      return response.data as KBArticle
    },
    enabled: !!identifier,
  })
}

export const useKBCategories = () => {
  return useQuery({
    queryKey: ['kb-categories'],
    queryFn: async () => {
      const response = await apiClient.listKBCategories()
      return response.data as KBCategory[]
    },
  })
}

export const useKBTags = () => {
  return useQuery({
    queryKey: ['kb-tags'],
    queryFn: async () => {
      const response = await apiClient.listKBTags()
      return response.data as KBTag[]
    },
  })
}

export const useKBSearch = (query: string, params?: { status?: string; category_id?: number; offset?: number; limit?: number }) => {
  return useQuery({
    queryKey: ['kb-search', query, params],
    queryFn: async () => {
      const response = await apiClient.searchKBArticles({ q: query, ...params })
      return response.data as KBSearchResponse
    },
    enabled: query.length >= 2,
  })
}
