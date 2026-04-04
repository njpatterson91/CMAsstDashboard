import { useState, useCallback, useEffect, useRef } from 'react'

const PREFIX = 'filters_'

/**
 * State hook that persists to sessionStorage, keyed by a stable identifier (typically tab type).
 * Restores state on mount, saves on every change.
 */
export function usePersistedFilters<T extends object>(
  key: string,
  defaultValue: T,
): [T, (update: Partial<T>) => void, () => void] {
  const storageKey = PREFIX + key
  const isFirst = useRef(true)

  const [filters, setFiltersRaw] = useState<T>(() => {
    try {
      const stored = sessionStorage.getItem(storageKey)
      if (stored) return { ...defaultValue, ...JSON.parse(stored) }
    } catch { /* use default */ }
    return defaultValue
  })

  // Persist to sessionStorage on every change (skip initial mount)
  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false
      return
    }
    sessionStorage.setItem(storageKey, JSON.stringify(filters))
  }, [filters, storageKey])

  const setFilters = useCallback((update: Partial<T>) => {
    setFiltersRaw(prev => ({ ...prev, ...update }))
  }, [])

  const resetFilters = useCallback(() => {
    setFiltersRaw(defaultValue)
    sessionStorage.removeItem(storageKey)
  }, [defaultValue, storageKey])

  return [filters, setFilters, resetFilters]
}
