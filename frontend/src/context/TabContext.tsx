import React, { createContext, useContext, useState, useCallback, useEffect, useRef, ReactNode } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
} from '@mui/material'
import { useSnackbar } from './SnackbarContext'
import { buildTabPath } from '../config/tabRegistry'

export interface TabItem {
  id: string
  label: string
  componentKey: string
  /** Optional params for parameterized tabs like YouthProfile */
  params?: Record<string, string>
  /** Whether the tab is pinned (cannot be closed) */
  pinned?: boolean
}

interface TabContextType {
  openTabs: TabItem[]
  activeTabId: string
  openTab: (item: Omit<TabItem, 'id'> & { id?: string }) => void
  closeTab: (id: string) => void
  activateTab: (id: string) => void
  closeOtherTabs: (id: string) => void
  closeAllTabs: () => void
  /** Update the label of a tab (e.g. after loading data) */
  updateTabLabel: (id: string, label: string) => void
  /** Mark a tab as having unsaved changes */
  markDirty: (tabId: string) => void
  /** Mark a tab as clean (saved) */
  markClean: (tabId: string) => void
  /** Check if a tab has unsaved changes */
  isTabDirty: (tabId: string) => boolean
  /** Last 5 recently opened tab entries (label + componentKey) */
  recentTabs: Array<{ label: string; componentKey: string }>
}

const TabContext = createContext<TabContextType | undefined>(undefined)

const MAX_TABS = 10

const SESSION_KEY_TABS = 'crm_open_tabs'
const SESSION_KEY_ACTIVE = 'crm_active_tab'
const SESSION_KEY_RECENT = 'crm_recent_tabs'
const MAX_RECENT = 5

function loadFromSession(): { tabs: TabItem[]; activeId: string } {
  try {
    const tabsJson = sessionStorage.getItem(SESSION_KEY_TABS)
    const activeId = sessionStorage.getItem(SESSION_KEY_ACTIVE)
    if (tabsJson) {
      const tabs = JSON.parse(tabsJson) as TabItem[]
      return { tabs, activeId: activeId || '' }
    }
  } catch {
    // ignore parse errors
  }
  return { tabs: [], activeId: '' }
}

export const TabProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const initial = loadFromSession()
  const [openTabs, setOpenTabs] = useState<TabItem[]>(initial.tabs)
  const [activeTabId, setActiveTabId] = useState<string>(initial.activeId)
  const [dirtyTabs, setDirtyTabs] = useState<Set<string>>(new Set())
  const [pendingCloseId, setPendingCloseId] = useState<string | null>(null)
  const dirtyTabsRef = useRef<Set<string>>(dirtyTabs)
  dirtyTabsRef.current = dirtyTabs
  const { showSnackbar } = useSnackbar()

  /** Update the browser URL to reflect the given tab (or clear to '/' if none). */
  const syncUrlToTab = useCallback((tab: TabItem | undefined, push: boolean) => {
    if (window.location.pathname === '/login') return
    const path = tab ? buildTabPath(tab.componentKey, tab.params) : '/'
    if (window.location.pathname !== path) {
      if (push) {
        window.history.pushState(null, '', path)
      } else {
        window.history.replaceState(null, '', path)
      }
    }
  }, [])

  // On mount: if the URL is generic ('/') but we have a restored active tab, update URL to match
  useEffect(() => {
    if (window.location.pathname === '/' && initial.activeId) {
      const activeTab = initial.tabs.find((t) => t.id === initial.activeId)
      if (activeTab) {
        const path = buildTabPath(activeTab.componentKey, activeTab.params)
        if (path !== '/') {
          window.history.replaceState(null, '', path)
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Recent tabs: last MAX_RECENT unique componentKeys opened
  const [recentTabs, setRecentTabs] = useState<Array<{ label: string; componentKey: string }>>(() => {
    try {
      const json = sessionStorage.getItem(SESSION_KEY_RECENT)
      if (json) return JSON.parse(json)
    } catch { /* ignore */ }
    return []
  })

  const addRecent = useCallback((label: string, componentKey: string) => {
    setRecentTabs((prev) => {
      const filtered = prev.filter((r) => r.componentKey !== componentKey)
      const next = [{ label, componentKey }, ...filtered].slice(0, MAX_RECENT)
      sessionStorage.setItem(SESSION_KEY_RECENT, JSON.stringify(next))
      return next
    })
  }, [])

  // Persist to sessionStorage on change
  useEffect(() => {
    sessionStorage.setItem(SESSION_KEY_TABS, JSON.stringify(openTabs))
  }, [openTabs])

  useEffect(() => {
    sessionStorage.setItem(SESSION_KEY_ACTIVE, activeTabId)
  }, [activeTabId])

  // Warn before browser close if any tab is dirty
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirtyTabsRef.current.size > 0) {
        e.preventDefault()
      }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [])

  const markDirty = useCallback((tabId: string) => {
    setDirtyTabs((prev) => {
      if (prev.has(tabId)) return prev
      const next = new Set(prev)
      next.add(tabId)
      return next
    })
  }, [])

  const markClean = useCallback((tabId: string) => {
    setDirtyTabs((prev) => {
      if (!prev.has(tabId)) return prev
      const next = new Set(prev)
      next.delete(tabId)
      return next
    })
  }, [])

  const isTabDirty = useCallback((tabId: string) => {
    return dirtyTabs.has(tabId)
  }, [dirtyTabs])

  const forceCloseTab = useCallback((id: string) => {
    setDirtyTabs((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })
    setOpenTabs((prev) => {
      const idx = prev.findIndex((t) => t.id === id)
      const next = prev.filter((t) => t.id !== id)
      setActiveTabId((currentActive) => {
        if (currentActive !== id) return currentActive
        if (next.length === 0) {
          syncUrlToTab(undefined, false)
          return ''
        }
        const newIdx = Math.min(idx, next.length - 1)
        syncUrlToTab(next[newIdx], false)
        return next[newIdx].id
      })
      return next
    })
  }, [syncUrlToTab])

  const openTab = useCallback(
    (item: Omit<TabItem, 'id'> & { id?: string }) => {
      const tabId = item.id || item.componentKey

      addRecent(item.label, item.componentKey)

      setOpenTabs((prev) => {
        const existing = prev.find((t) => t.id === tabId)
        if (existing) {
          // Already open — just activate and replace URL
          setActiveTabId(tabId)
          syncUrlToTab(existing, false)
          return prev
        }

        if (prev.length >= MAX_TABS) {
          showSnackbar(`Tab limit reached (${MAX_TABS}/${MAX_TABS}). Close a tab first.`, 'warning')
          return prev
        }

        const newTab: TabItem = {
          id: tabId,
          label: item.label,
          componentKey: item.componentKey,
          params: item.params,
          pinned: item.pinned ?? false,
        }

        setActiveTabId(tabId)
        syncUrlToTab(newTab, true)
        return [...prev, newTab]
      })
    },
    [addRecent, syncUrlToTab],
  )

  const closeTab = useCallback(
    (id: string) => {
      // If the tab has unsaved changes, show confirmation dialog
      if (dirtyTabsRef.current.has(id)) {
        setPendingCloseId(id)
        return
      }
      forceCloseTab(id)
    },
    [forceCloseTab],
  )

  const activateTab = useCallback((id: string) => {
    setActiveTabId(id)
    setOpenTabs((prev) => {
      const tab = prev.find((t) => t.id === id)
      syncUrlToTab(tab, false)
      return prev
    })
  }, [syncUrlToTab])

  const closeOtherTabs = useCallback(
    (id: string) => {
      setOpenTabs((prev) => {
        const kept = prev.filter((t) => t.id === id)
        const tab = kept[0]
        syncUrlToTab(tab, false)
        return kept
      })
      setActiveTabId(id)
    },
    [syncUrlToTab],
  )

  const closeAllTabs = useCallback(() => {
    setOpenTabs([])
    setActiveTabId('')
    syncUrlToTab(undefined, false)
  }, [syncUrlToTab])

  const updateTabLabel = useCallback((id: string, label: string) => {
    setOpenTabs((prev) => prev.map((t) => (t.id === id ? { ...t, label } : t)))
  }, [])

  const handleConfirmClose = useCallback(() => {
    if (pendingCloseId) {
      forceCloseTab(pendingCloseId)
      setPendingCloseId(null)
    }
  }, [pendingCloseId, forceCloseTab])

  const handleCancelClose = useCallback(() => {
    setPendingCloseId(null)
  }, [])

  return (
    <TabContext.Provider
      value={{
        openTabs,
        activeTabId,
        openTab,
        closeTab,
        activateTab,
        closeOtherTabs,
        closeAllTabs,
        updateTabLabel,
        markDirty,
        markClean,
        isTabDirty,
        recentTabs,
      }}
    >
      {children}
      <Dialog open={!!pendingCloseId} onClose={handleCancelClose}>
        <DialogTitle>Unsaved Changes</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This tab has unsaved changes. Are you sure you want to close it? Your changes will be lost.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelClose}>Cancel</Button>
          <Button onClick={handleConfirmClose} color="error" variant="contained">
            Discard & Close
          </Button>
        </DialogActions>
      </Dialog>
    </TabContext.Provider>
  )
}

export function useTabContext(): TabContextType {
  const ctx = useContext(TabContext)
  if (!ctx) throw new Error('useTabContext must be used within TabProvider')
  return ctx
}

export default TabContext
