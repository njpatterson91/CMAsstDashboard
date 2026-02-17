import React, { useContext, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useTheme as useMuiTheme } from '@mui/material/styles'
import {
  AppBar,
  Toolbar,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Box,
  Container,
  Avatar,
  Menu,
  MenuItem,
  Divider,
  IconButton,
  Collapse,
} from '@mui/material'
import {
  Person as PersonIcon,
  People as PeopleIcon,
  Description as DescriptionIcon,
  Event as EventIcon,
  Home as HomeIcon,
  Warning as WarningIcon,
  Assessment as AssessmentIcon,
  Dashboard as DashboardIcon,
  Logout as LogoutIcon,
  Brightness4 as DarkModeIcon,
  Brightness7 as LightModeIcon,
  Business as BusinessIcon,
  Settings as SettingsIcon,
  CheckCircle as CheckCircleIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Menu as MenuIcon,
  ExpandLess,
  ExpandMore,
  Psychology as PsychologyIcon,
  SupervisedUserCircle as SupervisedUserCircleIcon,
  FamilyRestroom as FamilyRestroomIcon,
  Security as SecurityIcon,
  Build as BuildIcon,
  EditNote as NoteIcon,
} from '@mui/icons-material'
import { AuthContext } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const DRAWER_WIDTH = 280
const DRAWER_WIDTH_COLLAPSED = 72

interface LayoutProps {
  children: React.ReactNode
}

interface MenuItem {
  label: string
  path?: string
  icon: JSX.Element
  children?: MenuItem[]
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate()
  const location = useLocation()
  const authContext = useContext(AuthContext)
  const muiTheme = useMuiTheme()
  const { mode, toggleTheme } = useTheme()
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null)
  const [isDrawerCollapsed, setIsDrawerCollapsed] = useState(false)
  const [expandedSections, setExpandedSections] = useState<string[]>(['BMS', 'Staff', 'Visitation'])

  // For PoC: Allow access without auth, but show limited user info
  const logout = authContext?.logout || (() => {})
  const user = authContext?.user || { email: 'guest@demo.com', role: 'guest' }

  const menuItems: MenuItem[] = [
    { label: 'Dashboard', path: '/', icon: <DashboardIcon /> },
    { label: 'Youth Tracking', path: '/youth', icon: <PersonIcon /> },
    { 
      label: 'Staff', 
      icon: <SupervisedUserCircleIcon />,
      children: [
        { label: 'Staff Management', path: '/staff', icon: <PeopleIcon /> },
        { label: 'JSW', path: '/jsw', icon: <PeopleIcon /> },
        { label: 'Contractors', path: '/contractors', icon: <BusinessIcon /> },
      ]
    },
    { 
      label: 'BMS', 
      icon: <PsychologyIcon />,
      children: [
        { label: 'Writeups', path: '/writeups', icon: <DescriptionIcon /> },
        { label: 'Writeup Queue', path: '/writeup-queue', icon: <DescriptionIcon /> },
        { label: 'Writeup Analytics', path: '/writeup-analytics', icon: <AssessmentIcon /> },
        { label: 'Point Totals', path: '/point-totals', icon: <AssessmentIcon /> },
        { label: 'SIRs', path: '/sirs', icon: <WarningIcon /> },
      ]
    },
    { 
      label: 'Visitation', 
      icon: <FamilyRestroomIcon />,
      children: [
        { label: 'Pending Approval', path: '/pending-approval', icon: <CheckCircleIcon /> },
        { label: 'Approved Visitors', path: '/approved-visitors', icon: <CheckCircleIcon /> },
        { label: 'Visitations', path: '/visitations', icon: <EventIcon /> },
      ]
    },
    { label: 'Dorm Assignments', path: '/dorm-assignments', icon: <HomeIcon /> },
    { label: 'Audit Tool', path: '/audit', icon: <BuildIcon /> },
    { label: 'Planner', path: '/notes', icon: <NoteIcon /> },
    { label: 'Admin', path: '/admin', icon: <SettingsIcon /> },
  ]

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget)
  }

  const handleMenuClose = () => {
    setAnchorEl(null)
  }

  const handleLogout = () => {
    handleMenuClose()
    logout()
    navigate('/login')
  }

  const toggleDrawer = () => {
    setIsDrawerCollapsed(!isDrawerCollapsed)
  }

  const toggleSection = (label: string) => {
    if (isDrawerCollapsed) {
      setIsDrawerCollapsed(false)
    }
    setExpandedSections((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    )
  }

  const isActive = (path: string) => location.pathname === path

  const isSectionActive = (section: MenuItem) => {
    if (section.path) return isActive(section.path)
    return section.children?.some(child => child.path && isActive(child.path)) || false
  }

  return (
    <Box sx={{ display: 'flex' }}>
      {/* AppBar */}
      <AppBar
        position="fixed"
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
        }}
      >
        <Toolbar>
          <DashboardIcon sx={{ mr: 2 }} />
          <Box sx={{ flexGrow: 1 }}>
            <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 600 }}>CM Assistant Dashboard</h1>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton
              onClick={toggleTheme}
              color="inherit"
              title={mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {mode === 'light' ? <DarkModeIcon /> : <LightModeIcon />}
            </IconButton>
            <span>{user?.email}</span>
            <Avatar
              onClick={handleMenuOpen}
              sx={{ cursor: 'pointer', bgcolor: muiTheme.palette.primary.dark }}
            >
              {user?.email?.charAt(0).toUpperCase()}
            </Avatar>
          </Box>
          <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
            <MenuItem disabled>{user?.email}</MenuItem>
            <Divider />
            <MenuItem onClick={handleLogout}>
              <LogoutIcon sx={{ mr: 1 }} />
              Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      {/* Sidebar */}
      <Drawer
        variant="permanent"
        sx={{
          width: isDrawerCollapsed ? DRAWER_WIDTH_COLLAPSED : DRAWER_WIDTH,
          flexShrink: 0,
          transition: 'width 0.3s',
          '& .MuiDrawer-paper': {
            width: isDrawerCollapsed ? DRAWER_WIDTH_COLLAPSED : DRAWER_WIDTH,
            boxSizing: 'border-box',
            marginTop: '64px',
            height: 'calc(100vh - 64px)',
            backgroundColor: muiTheme.palette.background.paper,
            transition: 'width 0.3s',
            overflowX: 'hidden',
          },
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', p: 1 }}>
          <IconButton onClick={toggleDrawer} size="small">
            {isDrawerCollapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
          </IconButton>
        </Box>
        <Divider />
        <List sx={{ pt: 0 }}>
          {menuItems.map((item) => (
            <React.Fragment key={item.label}>
              {/* Top level item */}
              <ListItem disablePadding>
                <ListItemButton
                  onClick={() => {
                    if (item.path) {
                      navigate(item.path)
                    } else if (item.children) {
                      toggleSection(item.label)
                    }
                  }}
                  sx={{
                    backgroundColor: isSectionActive(item)
                      ? muiTheme.palette.mode === 'light'
                        ? '#e3f2fd'
                        : 'rgba(25, 118, 210, 0.2)'
                      : 'transparent',
                    borderLeft: isSectionActive(item)
                      ? `4px solid ${muiTheme.palette.primary.main}`
                      : '4px solid transparent',
                    paddingLeft: isDrawerCollapsed ? '20px' : '16px',
                    justifyContent: isDrawerCollapsed ? 'center' : 'flex-start',
                    '&:hover': {
                      backgroundColor:
                        muiTheme.palette.mode === 'light'
                          ? '#f0f0f0'
                          : muiTheme.palette.action.hover,
                    },
                  }}
                  title={isDrawerCollapsed ? item.label : undefined}
                >
                  <ListItemIcon 
                    sx={{ 
                      color: isSectionActive(item) ? muiTheme.palette.primary.main : 'inherit',
                      minWidth: isDrawerCollapsed ? 0 : 56,
                      justifyContent: 'center',
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                  {!isDrawerCollapsed && (
                    <>
                      <ListItemText primary={item.label} />
                      {item.children && (
                        expandedSections.includes(item.label) ? <ExpandLess /> : <ExpandMore />
                      )}
                    </>
                  )}
                </ListItemButton>
              </ListItem>

              {/* Nested children */}
              {item.children && !isDrawerCollapsed && (
                <Collapse in={expandedSections.includes(item.label)} timeout="auto" unmountOnExit>
                  <List component="div" disablePadding>
                    {item.children.map((child) => (
                      <ListItem key={child.path} disablePadding>
                        <ListItemButton
                          onClick={() => child.path && navigate(child.path)}
                          sx={{
                            pl: 4,
                            backgroundColor: child.path && isActive(child.path)
                              ? muiTheme.palette.mode === 'light'
                                ? '#e3f2fd'
                                : 'rgba(25, 118, 210, 0.2)'
                              : 'transparent',
                            borderLeft: child.path && isActive(child.path)
                              ? `4px solid ${muiTheme.palette.primary.main}`
                              : '4px solid transparent',
                            '&:hover': {
                              backgroundColor:
                                muiTheme.palette.mode === 'light'
                                  ? '#f5f5f5'
                                  : muiTheme.palette.action.hover,
                            },
                          }}
                        >
                          <ListItemIcon 
                            sx={{ 
                              color: child.path && isActive(child.path) ? muiTheme.palette.primary.main : 'inherit',
                              minWidth: 40,
                            }}
                          >
                            {child.icon}
                          </ListItemIcon>
                          <ListItemText 
                            primary={child.label}
                            primaryTypographyProps={{ fontSize: '0.9rem' }}
                          />
                        </ListItemButton>
                      </ListItem>
                    ))}
                  </List>
                </Collapse>
              )}
            </React.Fragment>
          ))}
        </List>
      </Drawer>

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          marginLeft: 0,
          marginTop: '64px',
          minHeight: 'calc(100vh - 64px)',
          backgroundColor: muiTheme.palette.background.default,
          transition: 'margin-left 0.3s',
        }}
      >
        <Container maxWidth="lg" sx={{ py: 3 }}>
          {children}
        </Container>
      </Box>
    </Box>
  )
}

export default Layout
