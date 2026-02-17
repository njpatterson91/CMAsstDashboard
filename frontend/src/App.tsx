import './App.css'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { ThemeProvider as MuiThemeProvider, createTheme } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'
import { useTheme, ThemeProvider as CustomThemeProvider } from './context/ThemeContext'
import { AuthProvider } from './context/AuthContext'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import Dashboard from './pages/Dashboard'
import CoreDashboard from './pages/CoreDashboard'
import StaffDashboard from './pages/StaffDashboard'
import BMSDashboard from './pages/BMSDashboard'
import VisitationDashboard from './pages/VisitationDashboard'
import ToolsDashboard from './pages/ToolsDashboard'
import PendingApproval from './pages/PendingApproval'
import YouthTracking from './pages/YouthTracking'
import StaffManagement from './pages/StaffManagement'
import JSWManagement from './pages/JSWManagement'
import ContractorManagement from './pages/ContractorManagement'
import Writeups from './pages/Writeups'
import WriteupAnalytics from './pages/WriteupAnalytics'
import WriteupQueue from './pages/WriteupQueue'
import PointTotals from './pages/PointTotals'
import Visitations from './pages/Visitations'
import ApprovedVisitors from './pages/ApprovedVisitors'
import DormAssignments from './pages/DormAssignments'
import SIRs from './pages/SIRs'
import AuditTool from './pages/AuditTool'
import Notes from './pages/Notes'
import AdminPanel from './pages/AdminPanel'

const getTheme = (mode: 'light' | 'dark') =>
  createTheme({
    palette: {
      mode,
      primary: {
        main: '#1976d2',
        light: '#42a5f5',
        dark: '#1565c0',
      },
      secondary: {
        main: '#dc004e',
      },
      background: {
        default: mode === 'light' ? '#fafafa' : '#121212',
        paper: mode === 'light' ? '#ffffff' : '#1e1e1e',
      },
    },
    typography: {
      fontFamily: [
        '-apple-system',
        'BlinkMacSystemFont',
        '"Segoe UI"',
        'Roboto',
        '"Helvetica Neue"',
        'Arial',
        'sans-serif',
      ].join(','),
    },
  })

function AppContent() {
  const { mode } = useTheme()
  const theme = getTheme(mode)

  return (
    <MuiThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <AuthProvider>
          {/* Note: PoC routes are not protected - authentication will be added later */}
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <Layout>
                  <ErrorBoundary>
                    <Dashboard />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/core-dashboard"
              element={
                <Layout>
                  <ErrorBoundary>
                    <CoreDashboard />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/staff-dashboard"
              element={
                <Layout>
                  <ErrorBoundary>
                    <StaffDashboard />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/bms-dashboard"
              element={
                <Layout>
                  <ErrorBoundary>
                    <BMSDashboard />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/visitation-dashboard"
              element={
                <Layout>
                  <ErrorBoundary>
                    <VisitationDashboard />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/tools-dashboard"
              element={
                <Layout>
                  <ErrorBoundary>
                    <ToolsDashboard />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/pending-approval"
              element={
                <Layout>
                  <ErrorBoundary>
                    <PendingApproval />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/youth"
              element={
                <Layout>
                  <ErrorBoundary>
                    <YouthTracking />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/staff"
              element={
                <Layout>
                  <ErrorBoundary>
                    <StaffManagement />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/jsw"
              element={
                <Layout>
                  <ErrorBoundary>
                    <JSWManagement />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/contractors"
              element={
                <Layout>
                  <ErrorBoundary>
                    <ContractorManagement />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/writeups"
              element={
                <Layout>
                  <ErrorBoundary>
                    <Writeups />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/writeup-analytics"
              element={
                <Layout>
                  <ErrorBoundary>
                    <WriteupAnalytics />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/writeup-queue"
              element={
                <Layout>
                  <ErrorBoundary>
                    <WriteupQueue />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/point-totals"
              element={
                <Layout>
                  <ErrorBoundary>
                    <PointTotals />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/visitations"
              element={
               <Layout>
                  <ErrorBoundary>
                    <Visitations />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/approved-visitors"
              element={
                <Layout>
                  <ErrorBoundary>
                    <ApprovedVisitors />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/dorm-assignments"
              element={
                <Layout>
                  <ErrorBoundary>
                    <DormAssignments />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/sirs"
              element={
                <Layout>
                  <ErrorBoundary>
                    <SIRs />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/audit"
              element={
                <Layout>
                  <ErrorBoundary>
                    <AuditTool />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/notes"
              element={
                <Layout>
                  <ErrorBoundary>
                    <Notes />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route
              path="/admin"
              element={
                <Layout>
                  <ErrorBoundary>
                    <AdminPanel />
                  </ErrorBoundary>
                </Layout>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </Router>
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
