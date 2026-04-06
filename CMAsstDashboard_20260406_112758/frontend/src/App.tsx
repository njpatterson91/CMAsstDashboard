import './App.css'
import { useEffect, useCallback } from 'react'
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom'
import { ThemeProvider as MuiThemeProvider, createTheme } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'
import { useTheme, ThemeProvider as CustomThemeProvider } from './context/ThemeContext'
import { BASE_TYPOGRAPHY } from './config/themes'
import { AuthProvider } from './context/AuthContext'
import { TabProvider, useTabContext } from './context/TabContext'
import { WindowProvider } from './context/WindowContext'
import { SnackbarProvider } from './context/SnackbarContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import CRMLayout from './components/CRMLayout'
import { matchPath } from './config/tabRegistry'

// Eager-load login (needed before auth)
import LoginPage from './pages/LoginPage'

const buildMuiTheme = (palette: Record<string, any>) =>
  createTheme({
    palette,
    typography: BASE_TYPOGRAPHY,
    components: {
      MuiDialog: {
        defaultProps: {
          disablePortal: true,
        },
      },
      MuiButtonBase: {
        styleOverrides: {
          root: {
            '&:focus-visible': {
              outline: '2px solid',
              outlineColor: palette.primary?.main ?? '#1976d2',
              outlineOffset: '2px',
            },
          },
        },
      },
    },
  })

/**
 * Handles deep-link routing and browser back/forward navigation.
 * On initial load: opens the tab matching the current URL.
 * On popstate (back/forward): activates the tab matching the new URL.
 */
function DeepLinkHandler() {
  const navigate = useNavigate()
  const { openTab, openTabs, activateTab } = useTabContext()

  const openTabForPath = useCallback((path: string) => {
    if (path === '/' || path === '/login') return

    const result = matchPath(path)
    if (!result) return

    const { entry, params } = result
    const hasParams = Object.keys(params).length > 0
    openTab({
      id: hasParams ? `${entry.key}-${Object.values(params).join('-')}` : entry.key,
      label: entry.label,
      componentKey: entry.key,
      params: hasParams ? params : undefined,
    })
  }, [openTab])

  // On initial mount: open tab for current URL path
  useEffect(() => {
    openTabForPath(window.location.pathname)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Listen for browser back/forward (popstate)
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname
      if (path === '/' || path === '/login') return

      const result = matchPath(path)
      if (!result) return

      const { entry, params } = result
      const hasParams = Object.keys(params).length > 0
      const tabId = hasParams ? `${entry.key}-${Object.values(params).join('-')}` : entry.key

      // If already open, just activate — otherwise open it
      const existing = openTabs.find((t) => t.id === tabId)
      if (existing) {
        activateTab(tabId)
      } else {
        openTab({
          id: tabId,
          label: entry.label,
          componentKey: entry.key,
          params: hasParams ? params : undefined,
        })
      }
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [openTabs, openTab, activateTab])

  // Redirect /login → / after auth (React Router still handles /login route)
  useEffect(() => {
    if (window.location.pathname === '/login' && openTabs.length > 0) {
      navigate('/', { replace: true })
    }
  }, [openTabs, navigate])

  return null
}

function AppContent() {
  const { currentTheme } = useTheme()
  const theme = buildMuiTheme(currentTheme.palette)

  return (
    <MuiThemeProvider theme={theme}>
      <CssBaseline />
      <SnackbarProvider>
      <Router>
        <AuthProvider>
          <TabProvider>
            <WindowProvider>
            <DeepLinkHandler />
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="*"
                element={
                  <ProtectedRoute>
                    <CRMLayout />
                  </ProtectedRoute>
                }
              />
            </Routes>
            </WindowProvider>
          </TabProvider>
        </AuthProvider>
      </Router>
      </SnackbarProvider>
    </MuiThemeProvider>
  )
}

function App() {
  return (
    <CustomThemeProvider>
      <AppContent />
    </CustomThemeProvider>
  )
}

export default App
