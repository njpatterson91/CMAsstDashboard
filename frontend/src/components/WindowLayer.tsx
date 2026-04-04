import React, { Suspense } from 'react'
import { Box } from '@mui/material'
import { useTabContext } from '../context/TabContext'
import { useWindowContext } from '../context/WindowContext'
import { getRegistryEntry } from '../config/tabRegistry'
import ErrorBoundary from './ErrorBoundary'
import { LoadingSpinner } from './common'
import FloatingWindow from './FloatingWindow'

/**
 * Renders all floating/minimized windows as an overlay layer.
 * Positioned absolutely within the content area, above TabPanelContainer.
 */
const WindowLayer: React.FC = () => {
  const { openTabs } = useTabContext()
  const { windowStates } = useWindowContext()

  // Only render tabs that have a floating or minimized window state
  const floatingTabs = openTabs.filter((tab) => {
    const ws = windowStates.get(tab.id)
    return ws && (ws.mode === 'floating' || ws.mode === 'minimized')
  })

  if (floatingTabs.length === 0) return null

  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none', // Let clicks pass through to TabPanelContainer
        zIndex: 50,
        // Children (Rnd components) re-enable pointer events
        '& > *': {
          pointerEvents: 'auto',
        },
      }}
    >
      {floatingTabs.map((tab) => {
        const entry = getRegistryEntry(tab.componentKey)
        if (!entry) return null

        const ws = windowStates.get(tab.id)
        if (!ws) return null

        const Component = entry.component

        return (
          <FloatingWindow
            key={tab.id}
            tabId={tab.id}
            tabLabel={tab.label}
            componentKey={tab.componentKey}
            windowState={ws}
          >
            <ErrorBoundary inline>
              <Suspense fallback={<LoadingSpinner message="Loading page..." />}>
                {tab.params ? <Component {...tab.params} /> : <Component />}
              </Suspense>
            </ErrorBoundary>
          </FloatingWindow>
        )
      })}
    </Box>
  )
}

export default WindowLayer
