import { useEffect, useRef, useCallback, useState } from 'react'

const STORAGE_PREFIX = 'writeup_draft_'

interface UseAutoSaveOptions<T> {
  /** Unique key for this draft (e.g. writeup ID or 'new') */
  key: string
  /** Current form data to persist */
  data: T
  /** Debounce delay in ms (default 2000) */
  delay?: number
  /** Whether auto-save is enabled (default true) */
  enabled?: boolean
}

interface UseAutoSaveReturn<T> {
  /** Whether a saved draft was found on mount */
  hasDraft: boolean
  /** The draft data, if found */
  draftData: T | null
  /** Restore the draft (clears hasDraft flag) */
  restoreDraft: () => T | null
  /** Dismiss the draft prompt and clear stored data */
  discardDraft: () => void
  /** Manually clear the stored draft (call on successful save/submit) */
  clearDraft: () => void
}

export function useAutoSave<T>({
  key,
  data,
  delay = 2000,
  enabled = true,
}: UseAutoSaveOptions<T>): UseAutoSaveReturn<T> {
  const storageKey = `${STORAGE_PREFIX}${key}`
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isFirstRender = useRef(true)

  const [hasDraft, setHasDraft] = useState(false)
  const [draftData, setDraftData] = useState<T | null>(null)

  // On mount, check for existing draft
  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey)
      if (stored) {
        const parsed = JSON.parse(stored) as T
        setDraftData(parsed)
        setHasDraft(true)
      }
    } catch {
      localStorage.removeItem(storageKey)
    }
  }, [storageKey])

  // Debounced save to localStorage
  useEffect(() => {
    // Skip saving on first render (avoids overwriting draft before user decides)
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    if (!enabled) return

    if (timerRef.current) clearTimeout(timerRef.current)

    timerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(data))
      } catch {
        // localStorage full or unavailable — fail silently
      }
    }, delay)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [data, delay, enabled, storageKey])

  const restoreDraft = useCallback((): T | null => {
    setHasDraft(false)
    return draftData
  }, [draftData])

  const discardDraft = useCallback(() => {
    setHasDraft(false)
    setDraftData(null)
    localStorage.removeItem(storageKey)
  }, [storageKey])

  const clearDraft = useCallback(() => {
    setHasDraft(false)
    setDraftData(null)
    localStorage.removeItem(storageKey)
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [storageKey])

  return { hasDraft, draftData, restoreDraft, discardDraft, clearDraft }
}
