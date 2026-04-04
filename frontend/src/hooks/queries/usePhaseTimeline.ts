import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../services/api'

export interface PhaseRecord {
  youth_name: string
  security_type: string
  points_lost: number
  points_received: number
  points_possible: number
  percent: number
  phase: string | null
  date_off_red: string | null
  week_start: string | null
  week_end: string | null
  source_file: string
  title: string
  running_received: number
  running_lost: number
}

export interface PhaseTimelineData {
  records: PhaseRecord[]
  youth_names: string[]
  security_types: string[]
}

export const usePhaseTimelineRecords = () => {
  return useQuery({
    queryKey: ['phase-timeline-records'],
    queryFn: async () => {
      const response = await apiClient.get('/phase-timeline/records')
      return response.data as PhaseTimelineData
    },
  })
}
