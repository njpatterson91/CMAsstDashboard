import React, { Suspense } from 'react'
import { Box, Typography } from '@mui/material'
import { useTheme as useMuiTheme } from '@mui/material/styles'
import DashboardIcon from '@mui/icons-material/Dashboard'
import { useTabContext } from '../context/TabContext'
import { useWindowContext } from '../context/WindowContext'
import { getRegistryEntry } from '../config/tabRegistry'
import ErrorBoundary from './ErrorBoundary'
import { LoadingSpinner } from './common'

/** Transparent empty-state — wallpaper shows through from CRMLayout */
const EmptyState: React.FC = () => {
  const theme = useMuiTheme()
  const isDark = theme.palette.mode === 'dark'

  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        userSelect: 'none',
        pointerEvents: 'none',
      }}
    >
      <DashboardIcon
        sx={{
          fontSize: 72,
          color: isDark ? 'rgba(144,202,249,0.25)' : 'rgba(25,118,210,0.18)',
          mb: 2,
        }}
      />
      <Typography
        variant="h5"
        sx={{
          fontWeight: 600,
          color: isDark ? 'rgba(144,202,249,0.6)' : 'rgba(25,118,210,0.5)',
          textShadow: isDark ? '0 2px 8px rgba(0,0,0,0.6)' : '0 2px 8px rgba(255,255,255,0.6)',
          mb: 1,
        }}
      >
        CM Assistant
      </Typography>
      <Typography
        variant="body2"
        sx={{
          color: isDark ? 'rgba(144,202,249,0.4)' : 'rgba(25,118,210,0.35)',
          textShadow: isDark ? '0 1px 4px rgba(0,0,0,0.5)' : '0 1px 4px rgba(255,255,255,0.5)',
          letterSpacing: 0.5,
        }}
      >
        Click Start to open a page
      </Typography>
    </Box>
  )
}

/**
 * Renders ALL open tabs simultaneously — active tab is visible (`display: block`),
 * inactive tabs are hidden (`display: none`) but remain mounted to preserve state.
 */
const TabPanelContainer: React.FC = () => {
  const { openTabs, activeTabId } = useTabContext()
  const { windowStates } = useWindowContext()

  // Only render tabs that are in tabbed mode (no window state = tabbed by default)
  const tabbedTabs = openTabs.filter((tab) => {
    const ws = windowStates.get(tab.id)
    return !ws || ws.mode === 'tabbed'
  })

  const showEmpty = tabbedTabs.length === 0 || !activeTabId ||
    !tabbedTabs.some((t) => t.id === activeTabId)

  return (
    <Box sx={{ height: '100%', position: 'relative', overflow: 'hidden' }}>
      {showEmpty && <EmptyState />}
      {tabbedTabs.map((tab) => {
        const entry = getRegistryEntry(tab.componentKey)
        if (!entry) return null

        const Component = entry.component
        const isActive = tab.id === activeTabId

        return (
          <Box
            key={tab.id}
            role="tabpanel"
            id={`tabpanel-${tab.id}`}
            aria-hidden={!isActive}
            sx={{
              display: isActive ? 'block' : 'none',
              position: 'absolute',
              inset: 0,
              overflow: 'auto',
              px: { xs: 2, sm: 3, md: 4 },
              py: { xs: 2, sm: 3 },
            }}
          >
            <ErrorBoundary inline>
              <Suspense fallback={<LoadingSpinner message="Loading page..." />}>
                {/* Pass params for parameterized pages like YouthProfile */}
                {tab.params ? <Component {...tab.params} /> : <Component />}
              </Suspense>
            </ErrorBoundary>
          </Box>
        )
      })}
    </Box>
  )
}

export default TabPanelContainer
