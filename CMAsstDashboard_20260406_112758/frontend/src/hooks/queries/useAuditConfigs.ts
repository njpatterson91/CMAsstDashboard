import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../services/api'

interface AuditConfigSummary {
  id: number
  name: string
  description: string
  rule_count: number
  date_modified: string
}

export const useAuditConfigs = () => {
  return useQuery({
    queryKey: ['audit-configs'],
    queryFn: async () => {
      const response = await apiClient.get<AuditConfigSummary[]>('/audit-configs/')
      return response.data
    },
  })
}
