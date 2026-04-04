import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react'
import { useTabContext } from './TabContext'

export type WindowMode = 'tabbed' | 'floating' | 'minimized'

export interface WindowBounds {
  x: number
  y: number
  width: number
  height: number
}

export interface WindowState {
  mode: WindowMode
  x: number
  y: number
  width: number
  height: number
  zIndex: number
  maximized: boolean
  /** Saved bounds before maximize, restored on un-maximize */
  prevBounds?: WindowBounds
}

interface WindowContextType {
  windowStates: Map<string, WindowState>
  getWindowState: (tabId: string) => WindowState | undefined
  floatTab: (tabId: string, bounds?: Partial<WindowBounds>) => void
  dockTab: (tabId: string) => void
  minimizeWindow: (tabId: string) => void
  restoreWindow: (tabId: string) => void
  maximizeWindow: (tabId: string) => void
  toggleMaximize: (tabId: string) => void
  bringToFront: (tabId: string) => void
  updateWindowBounds: (tabId: string, bounds: Partial<WindowBounds>) => void
  cascadeAll: () => void
  tileAll: () => void
  /** Number of floating (non-minimized) windows */
  floatingCount: number
}

const WindowContext = createContext<WindowContextType | undefined>(undefined)

const SESSION_KEY_WINDOWS = 'crm_window_states'
const BASE_Z_INDEX = 100
const DEFAULT_WIDTH = 900
const DEFAULT_HEIGHT = 600
const CASCADE_OFFSET = 30

function serializeStates(map: Map<string, WindowState>): string {
  return JSON.stringify(Array.from(map.entries()))
}

function deserializeStates(json: string): Map<string, WindowState> {
  try {
    const entries = JSON.parse(json) as [string, WindowState][]
    return new Map(entries)
  } catch {
    return new Map()
  }
}

function loadWindowStates(): Map<string, WindowState> {
  try {
    const json = sessionStorage.getItem(SESSION_KEY_WINDOWS)
    if (json) return deserializeStates(json)
  } catch { /* ignore */ }
  return new Map()
}

export const WindowProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { openTabs } = useTabContext()
  const [windowStates, setWindowStates] = useState<Map<string, WindowState>>(loadWindowStates)
  const [topZ, setTopZ] = useState(() => {
    let max = BASE_Z_INDEX
    const loaded = loadWindowStates()
    loaded.forEach((ws) => { if (ws.zIndex > max) max = ws.zIndex })
    return max
  })

  // Persist to sessionStorage on change
  useEffect(() => {
    sessionStorage.setItem(SESSION_KEY_WINDOWS, serializeStates(windowStates))
  }, [windowStates])

  // Clean up window states for tabs that no longer exist
  useEffect(() => {
    const tabIds = new Set(openTabs.map((t) => t.id))
    setWindowStates((prev) => {
      let changed = false
      const next = new Map(prev)
      for (const key of next.keys()) {
        if (!tabIds.has(key)) {
          next.delete(key)
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [openTabs])

  // Auto-float new tabs that don't have a window state yet
  useEffect(() => {
    setWindowStates((prev) => {
      let changed = false
      const next = new Map(prev)
      let z = topZ

      for (const tab of openTabs) {
        if (!next.has(tab.id)) {
          changed = true
          z++
          const floatingCount = Array.from(next.values()).filter(
            (ws) => ws.mode === 'floating' || ws.mode === 'minimized',
          ).length
          const offset = floatingCount * CASCADE_OFFSET
          next.set(tab.id, {
            mode: 'floating',
            x: 60 + offset,
            y: 40 + offset,
            width: DEFAULT_WIDTH,
            height: DEFAULT_HEIGHT,
            zIndex: z,
            maximized: false,
          })
        }
      }

      if (changed) setTopZ(z)
      return changed ? next : prev
    })
  }, [openTabs, topZ])

  const getWindowState = useCallback((tabId: string) => {
    return windowStates.get(tabId)
  }, [windowStates])

  const floatTab = useCallback((tabId: string, bounds?: Partial<WindowBounds>) => {
    setWindowStates((prev) => {
      const next = new Map(prev)
      const existing = prev.get(tabId)
      const floatingCount = Array.from(prev.values()).filter(
        (ws) => ws.mode === 'floating' || ws.mode === 'minimized',
      ).length
      const offset = floatingCount * CASCADE_OFFSET

      const z = topZ + 1
      setTopZ(z)

      next.set(tabId, {
        mode: 'floating',
        x: bounds?.x ?? existing?.x ?? 60 + offset,
        y: bounds?.y ?? existing?.y ?? 40 + offset,
        width: bounds?.width ?? existing?.width ?? DEFAULT_WIDTH,
        height: bounds?.height ?? existing?.height ?? DEFAULT_HEIGHT,
        zIndex: z,
        maximized: false,
        prevBounds: existing?.prevBounds,
      })
      return next
    })
  }, [topZ])

  const dockTab = useCallback((tabId: string) => {
    setWindowStates((prev) => {
      const next = new Map(prev)
      next.delete(tabId)
      return next
    })
  }, [])

  const minimizeWindow = useCallback((tabId: string) => {
    setWindowStates((prev) => {
      const ws = prev.get(tabId)
      if (!ws || ws.mode === 'minimized') return prev
      const next = new Map(prev)
      next.set(tabId, { ...ws, mode: 'minimized' })
      return next
    })
  }, [])

  const restoreWindow = useCallback((tabId: string) => {
    setWindowStates((prev) => {
      const ws = prev.get(tabId)
      if (!ws) return prev
      const next = new Map(prev)
      const z = topZ + 1
      setTopZ(z)
      next.set(tabId, { ...ws, mode: 'floating', zIndex: z })
      return next
    })
  }, [topZ])

  const maximizeWindow = useCallback((tabId: string) => {
    setWindowStates((prev) => {
      const ws = prev.get(tabId)
      if (!ws || ws.mode !== 'floating') return prev
      const next = new Map(prev)
      const z = topZ + 1
      setTopZ(z)
      next.set(tabId, {
        ...ws,
        maximized: true,
        prevBounds: { x: ws.x, y: ws.y, width: ws.width, height: ws.height },
        x: 0,
        y: 0,
        width: 9999, // sentinel — FloatingWindow will use 100%
        height: 9999,
        zIndex: z,
      })
      return next
    })
  }, [topZ])

  const toggleMaximize = useCallback((tabId: string) => {
    setWindowStates((prev) => {
      const ws = prev.get(tabId)
      if (!ws || ws.mode !== 'floating') return prev
      const next = new Map(prev)
      const z = topZ + 1
      setTopZ(z)

      if (ws.maximized && ws.prevBounds) {
        // Restore
        next.set(tabId, {
          ...ws,
          maximized: false,
          x: ws.prevBounds.x,
          y: ws.prevBounds.y,
          width: ws.prevBounds.width,
          height: ws.prevBounds.height,
          prevBounds: undefined,
          zIndex: z,
        })
      } else {
        // Maximize
        next.set(tabId, {
          ...ws,
          maximized: true,
          prevBounds: { x: ws.x, y: ws.y, width: ws.width, height: ws.height },
          x: 0,
          y: 0,
          width: 9999,
          height: 9999,
          zIndex: z,
        })
      }
      return next
    })
  }, [topZ])

  const bringToFront = useCallback((tabId: string) => {
    setWindowStates((prev) => {
      const ws = prev.get(tabId)
      if (!ws) return prev
      // Already on top
      if (ws.zIndex >= topZ) return prev
      const next = new Map(prev)
      const z = topZ + 1
      setTopZ(z)
      next.set(tabId, { ...ws, zIndex: z })
      return next
    })
  }, [topZ])

  const updateWindowBounds = useCallback((tabId: string, bounds: Partial<WindowBounds>) => {
    setWindowStates((prev) => {
      const ws = prev.get(tabId)
      if (!ws) return prev
      const next = new Map(prev)
      next.set(tabId, {
        ...ws,
        x: bounds.x ?? ws.x,
        y: bounds.y ?? ws.y,
        width: bounds.width ?? ws.width,
        height: bounds.height ?? ws.height,
      })
      return next
    })
  }, [])

  const cascadeAll = useCallback(() => {
    setWindowStates((prev) => {
      const next = new Map(prev)
      let i = 0
      let z = topZ
      for (const [tabId, ws] of next.entries()) {
        if (ws.mode === 'floating') {
          z++
          next.set(tabId, {
            ...ws,
            x: 40 + i * CASCADE_OFFSET,
            y: 20 + i * CASCADE_OFFSET,
            width: DEFAULT_WIDTH,
            height: DEFAULT_HEIGHT,
            maximized: false,
            prevBounds: undefined,
            zIndex: z,
          })
          i++
        }
      }
      setTopZ(z)
      return next
    })
  }, [topZ])

  const tileAll = useCallback(() => {
    setWindowStates((prev) => {
      const floating = Array.from(prev.entries()).filter(([, ws]) => ws.mode === 'floating')
      if (floating.length === 0) return prev

      const next = new Map(prev)
      const count = floating.length
      // Compute grid dimensions
      const cols = Math.ceil(Math.sqrt(count))
      const rows = Math.ceil(count / cols)
      let z = topZ

      // We'll use percentage-ish values — the actual container size is
      // resolved at render time. Use a reasonable approximation:
      // ContentArea is roughly window.innerWidth × (window.innerHeight - 44)
      const areaW = window.innerWidth
      const areaH = window.innerHeight - 44 // Taskbar only
      const tileW = Math.floor(areaW / cols)
      const tileH = Math.floor(areaH / rows)

      floating.forEach(([tabId, ws], idx) => {
        const col = idx % cols
        const row = Math.floor(idx / cols)
        z++
        next.set(tabId, {
          ...ws,
          x: col * tileW,
          y: row * tileH,
          width: tileW,
          height: tileH,
          maximized: false,
          prevBounds: undefined,
          zIndex: z,
        })
      })

      setTopZ(z)
      return next
    })
  }, [topZ])

  const floatingCount = Array.from(windowStates.values()).filter(
    (ws) => ws.mode === 'floating',
  ).length

  return (
    <WindowContext.Provider
      value={{
        windowStates,
        getWindowState,
        floatTab,
        dockTab,
        minimizeWindow,
        restoreWindow,
        maximizeWindow,
        toggleMaximize,
        bringToFront,
        updateWindowBounds,
        cascadeAll,
        tileAll,
        floatingCount,
      }}
    >
      {children}
    </WindowContext.Provider>
  )
}

export function useWindowContext(): WindowContextType {
  const ctx = useContext(WindowContext)
  if (!ctx) throw new Error('useWindowContext must be used within WindowProvider')
  return ctx
}
