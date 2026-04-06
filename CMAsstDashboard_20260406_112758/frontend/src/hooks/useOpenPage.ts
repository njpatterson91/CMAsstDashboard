import { useCallback } from 'react'
import { useTabContext } from '../context/TabContext'
import { getRegistryEntryByPath, getRegistryEntry } from '../config/tabRegistry'

/**
 * Hook for page components to navigate to other pages via the tab system.
 * Drop-in replacement for common `useNavigate()` patterns.
 */
export function useOpenPage() {
  const { openTab } = useTabContext()

  /** Navigate to a page by its route path (e.g. '/reports', '/youth') */
  const navigateToPath = useCallback(
    (path: string) => {
      const entry = getRegistryEntryByPath(path)
      if (entry) {
        openTab({ label: entry.label, componentKey: entry.key })
      } else {
        // Fallback: try to open dashboard
        console.warn(`No tab registry entry for path: ${path}`)
        openTab({ label: 'Dashboard', componentKey: 'dashboard' })
      }
    },
    [openTab],
  )

  /** Navigate to a page by its registry key (e.g. 'dashboard', 'writeups') */
  const navigateToKey = useCallback(
    (key: string) => {
      const entry = getRegistryEntry(key)
      if (entry) {
        openTab({ label: entry.label, componentKey: entry.key })
      }
    },
    [openTab],
  )

  /** Open a youth profile tab */
  const openYouthProfile = useCallback(
    (youthId: number | string, name?: string) => {
      openTab({
        id: `youth-profile-${youthId}`,
        label: name || `Youth #${youthId}`,
        componentKey: 'youth-profile',
        params: { id: String(youthId) },
      })
    },
    [openTab],
  )

  return { navigateToPath, navigateToKey, openYouthProfile, openTab }
}
