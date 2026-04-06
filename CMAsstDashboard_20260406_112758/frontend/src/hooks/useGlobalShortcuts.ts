import { useEffect, useState, useCallback } from 'react'
import { useTabContext } from '../context/TabContext'
import { useWindowContext } from '../context/WindowContext'

interface ShortcutsHelpState {
  open: boolean
  onClose: () => void
}

export function useGlobalShortcuts(): ShortcutsHelpState {
  const { openTabs, activeTabId, activateTab, closeTab } = useTabContext()
  const { windowStates, floatTab, dockTab, minimizeWindow, restoreWindow } = useWindowContext()
  const [helpOpen, setHelpOpen] = useState(false)

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const mod = e.metaKey || e.ctrlKey
    const target = e.target as HTMLElement
    const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable

    // Ctrl/Cmd+K — open Spotlight search
    if (mod && e.key === 'k') {
      e.preventDefault()
      window.dispatchEvent(new CustomEvent('spotlight-toggle'))
      return
    }

    // Ctrl/Cmd+W — close active tab
    if (mod && e.key === 'w') {
      e.preventDefault()
      if (activeTabId) closeTab(activeTabId)
      return
    }

    // Ctrl/Cmd+Shift+F — float/dock active window
    if (mod && e.shiftKey && (e.key === 'f' || e.key === 'F')) {
      e.preventDefault()
      if (activeTabId) {
        const ws = windowStates.get(activeTabId)
        if (ws && (ws.mode === 'floating' || ws.mode === 'minimized')) {
          dockTab(activeTabId)
        } else {
          floatTab(activeTabId)
        }
      }
      return
    }

    // Ctrl/Cmd+Shift+M — minimize/restore active floating window
    if (mod && e.shiftKey && (e.key === 'm' || e.key === 'M')) {
      e.preventDefault()
      if (activeTabId) {
        const ws = windowStates.get(activeTabId)
        if (ws && ws.mode === 'floating') {
          minimizeWindow(activeTabId)
        } else if (ws && ws.mode === 'minimized') {
          restoreWindow(activeTabId)
        }
      }
      return
    }

    // Ctrl/Cmd+1-9 — switch to tab by index
    if (mod && e.key >= '1' && e.key <= '9') {
      e.preventDefault()
      const idx = parseInt(e.key) - 1
      if (idx < openTabs.length) {
        activateTab(openTabs[idx].id)
      }
      return
    }

    // ? — show shortcuts help (only when not in an input)
    if (e.key === '?' && !isInput) {
      e.preventDefault()
      setHelpOpen(true)
      return
    }
  }, [activeTabId, openTabs, closeTab, activateTab, windowStates, floatTab, dockTab, minimizeWindow, restoreWindow])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  return {
    open: helpOpen,
    onClose: () => setHelpOpen(false),
  }
}

export const SHORTCUTS = [
  { keys: 'Ctrl/⌘ + K', description: 'Spotlight search' },
  { keys: 'Ctrl/⌘ + W', description: 'Close active tab' },
  { keys: 'Ctrl/⌘ + Shift + F', description: 'Float / dock active window' },
  { keys: 'Ctrl/⌘ + Shift + M', description: 'Minimize / restore window' },
  { keys: 'Ctrl/⌘ + 1-9', description: 'Switch to tab by number' },
  { keys: '?', description: 'Show keyboard shortcuts' },
]
