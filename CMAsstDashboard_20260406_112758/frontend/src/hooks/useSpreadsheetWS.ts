import { useState, useCallback, useEffect, useRef } from 'react'
import type { WSPresenceUser, WSMessageType } from '../types/spreadsheet'
import { API_BASE_URL } from '../services/api'

/** Derive WS base from the HTTP API base URL. */
function getWsBase(): string {
  // API_BASE_URL may be relative ("/api") or absolute ("http://host:port/api")
  const url = new URL(API_BASE_URL, window.location.origin)
  const protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${url.host}`
}

const RECONNECT_DELAY = 3000
const MAX_RECONNECT_ATTEMPTS = 10

/**
 * WebSocket hook for real-time spreadsheet collaboration.
 * Manages connection lifecycle, presence tracking, and message broadcasting.
 */
export function useSpreadsheetWS(spreadsheetId: number) {
  const [connectedUsers, setConnectedUsers] = useState<WSPresenceUser[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectAttemptsRef = useRef(0)
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = useRef(true)

  // Message handler refs to avoid stale closures
  const onCellUpdateRef = useRef<((msg: Record<string, unknown>) => void) | null>(null)

  const connect = useCallback(() => {
    if (!spreadsheetId || spreadsheetId <= 0) return

    const token = localStorage.getItem('auth_token')
    if (!token) return

    const wsBase = getWsBase()
    const wsUrl = `${wsBase}/ws/spreadsheets/${spreadsheetId}?token=${encodeURIComponent(token)}`

    try {
      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        if (!mountedRef.current) return
        setIsConnected(true)
        reconnectAttemptsRef.current = 0
      }

      ws.onmessage = (event) => {
        if (!mountedRef.current) return
        try {
          const msg = JSON.parse(event.data)
          const type = msg.type as WSMessageType

          switch (type) {
            case 'presence':
              setConnectedUsers(
                (msg.users || []).map((u: Record<string, unknown>) => ({
                  user_id: u.user_id as number,
                  username: u.username as string,
                  display_name: u.display_name as string,
                  editing_cell: u.editing_cell as { row_id: number; column_id: number } | null,
                }))
              )
              break

            case 'user_joined':
              setConnectedUsers(prev => {
                const exists = prev.some(u => u.user_id === msg.user_id)
                if (exists) return prev
                return [...prev, {
                  user_id: msg.user_id,
                  username: msg.username,
                  display_name: msg.display_name,
                  editing_cell: null,
                }]
              })
              break

            case 'user_left':
              setConnectedUsers(prev => prev.filter(u => u.user_id !== msg.user_id))
              break

            case 'cell_focus':
              setConnectedUsers(prev => prev.map(u =>
                u.user_id === msg.user_id
                  ? { ...u, editing_cell: { row_id: msg.row_id, column_id: msg.column_id } }
                  : u
              ))
              break

            case 'cell_blur':
              setConnectedUsers(prev => prev.map(u =>
                u.user_id === msg.user_id ? { ...u, editing_cell: null } : u
              ))
              break

            case 'cell_update':
              // Pass to external handler (SpreadsheetView will use this to update grid)
              onCellUpdateRef.current?.(msg)
              break
          }
        } catch {
          // Ignore parse errors
        }
      }

      ws.onclose = (event) => {
        if (!mountedRef.current) return
        setIsConnected(false)
        wsRef.current = null

        // Don't reconnect if auth failed or component unmounted
        if (event.code === 4003) return

        // Auto-reconnect
        if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
          reconnectAttemptsRef.current += 1
          reconnectTimerRef.current = setTimeout(connect, RECONNECT_DELAY)
        }
      }

      ws.onerror = () => {
        // onclose will fire after onerror, so reconnect logic is handled there
      }
    } catch {
      // Connection failed, will retry via onclose
    }
  }, [spreadsheetId])

  // Connect on mount, disconnect on unmount
  useEffect(() => {
    mountedRef.current = true
    connect()

    return () => {
      mountedRef.current = false
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current)
      }
      if (wsRef.current) {
        wsRef.current.close(1000, 'Component unmounted')
        wsRef.current = null
      }
    }
  }, [connect])

  const sendMessage = useCallback((msg: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg))
    }
  }, [])

  const sendCellUpdate = useCallback(
    (rowId: number, columnId: number, value: unknown) => {
      sendMessage({ type: 'cell_update', row_id: rowId, column_id: columnId, value })
    },
    [sendMessage],
  )

  const sendCellFocus = useCallback(
    (rowId: number, columnId: number) => {
      sendMessage({ type: 'cell_focus', row_id: rowId, column_id: columnId })
    },
    [sendMessage],
  )

  const sendCellBlur = useCallback(
    (rowId: number, columnId: number) => {
      sendMessage({ type: 'cell_blur', row_id: rowId, column_id: columnId })
    },
    [sendMessage],
  )

  return {
    connectedUsers,
    isConnected,
    sendCellUpdate,
    sendCellFocus,
    sendCellBlur,
    onCellUpdateRef,
  }
}
