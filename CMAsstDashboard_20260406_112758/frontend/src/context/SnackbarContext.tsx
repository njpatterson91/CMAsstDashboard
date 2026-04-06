import React, { createContext, useContext, useState, useCallback } from 'react'
import { Snackbar, Alert, type AlertColor } from '@mui/material'

interface SnackbarItem {
  id: number
  message: string
  severity: AlertColor
}

interface SnackbarContextValue {
  showSnackbar: (message: string, severity?: AlertColor) => void
}

const SnackbarContext = createContext<SnackbarContextValue | null>(null)

let nextId = 0
const MAX_STACK = 3

export const SnackbarProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<SnackbarItem[]>([])

  const showSnackbar = useCallback((message: string, severity: AlertColor = 'success') => {
    const id = ++nextId
    setItems(prev => {
      const next = [...prev, { id, message, severity }]
      return next.length > MAX_STACK ? next.slice(-MAX_STACK) : next
    })
  }, [])

  const handleClose = useCallback((id: number) => {
    setItems(prev => prev.filter(item => item.id !== id))
  }, [])

  return (
    <SnackbarContext.Provider value={{ showSnackbar }}>
      {children}
      {items.map((item, index) => (
        <Snackbar
          key={item.id}
          open
          autoHideDuration={2500}
          onClose={() => handleClose(item.id)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          sx={{ bottom: `${(index * 60) + 24}px !important` }}
        >
          <Alert
            onClose={() => handleClose(item.id)}
            severity={item.severity}
            variant="filled"
            sx={{ width: '100%' }}
          >
            {item.message}
          </Alert>
        </Snackbar>
      ))}
    </SnackbarContext.Provider>
  )
}

export const useSnackbar = (): SnackbarContextValue => {
  const ctx = useContext(SnackbarContext)
  if (!ctx) throw new Error('useSnackbar must be used within SnackbarProvider')
  return ctx
}
