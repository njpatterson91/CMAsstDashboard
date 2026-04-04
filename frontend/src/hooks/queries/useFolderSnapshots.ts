import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../services/api'

interface SnapshotSummary {
  id: number
  label: string
  date_created: string
}

interface SnapshotDetail {
  id: number
  youth_id: number
  label: string
  tree_json: string
  date_created: string
}

export const useYouthSnapshots = (youthId: number | '') => {
  return useQuery({
    queryKey: ['folder-snapshots', 'youth', youthId],
    queryFn: async () => {
      const response = await apiClient.get<SnapshotSummary[]>(`/folder-snapshots/youth/${youthId}`)
      return response.data
    },
    enabled: !!youthId,
  })
}

export const useSnapshotDetail = (snapshotId: number | '') => {
  return useQuery({
    queryKey: ['folder-snapshots', snapshotId],
    queryFn: async () => {
      const response = await apiClient.get<SnapshotDetail>(`/folder-snapshots/${snapshotId}`)
      return { ...response.data, parsedTree: JSON.parse(response.data.tree_json) as Record<string, unknown> }
    },
    enabled: !!snapshotId,
  })
}
