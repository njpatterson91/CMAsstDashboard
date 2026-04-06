import React, { useState, useMemo } from 'react'
import {
  Box,
  Button,
  IconButton,
  Typography,
  Menu,
  MenuItem,
  Divider,
  Tooltip,
  Autocomplete,
  TextField,
  InputAdornment,
  ListItemIcon,
  ListItemText,
} from '@mui/material'
import { useTheme as useMuiTheme } from '@mui/material/styles'
import AppsIcon from '@mui/icons-material/Apps'
import CloseIcon from '@mui/icons-material/Close'
import SearchIcon from '@mui/icons-material/Search'
import PersonIcon from '@mui/icons-material/Person'
import MinimizeIcon from '@mui/icons-material/Minimize'
import PushPinIcon from '@mui/icons-material/PushPin'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import ViewStreamIcon from '@mui/icons-material/ViewStream'
import GridViewIcon from '@mui/icons-material/GridView'
import { useTabContext } from '../context/TabContext'
import { useWindowContext } from '../context/WindowContext'
import { getRegistryEntry } from '../config/tabRegistry'
import { useYouth } from '../hooks/queries/useYouth'
import type { Youth } from '../types'
import StartMenu from './StartMenu'

export const TASKBAR_HEIGHT = 44

const Taskbar: React.FC = () => {
  const muiTheme = useMuiTheme()
  const { openTabs, activeTabId, activateTab, openTab, closeTab, closeOtherTabs, closeAllTabs } =
    useTabContext()
  const {
    windowStates,
    floatTab,
    dockTab,
    minimizeWindow,
    restoreWindow,
    bringToFront,
    cascadeAll,
    tileAll,
    floatingCount,
  } = useWindowContext()

  const [startMenuOpen, setStartMenuOpen] = useState(false)
  const [searchInput, setSearchInput] = useState('')

  // Youth search data
  const { data: youthList = [] } = useYouth(false)

  const filteredYouth = useMemo(() => {
    if (!searchInput.trim()) return []
    const q = searchInput.toLowerCase()
    return youthList
      .filter(
        (y) =>
          `${y.first_name} ${y.last_name}`.toLowerCase().includes(q) ||
          y.last_name.toLowerCase().includes(q) ||
          y.first_name.toLowerCase().includes(q),
      )
      .slice(0, 15)
  }, [searchInput, youthList])

  const handleYouthSelect = (_: unknown, youth: Youth | null) => {
    if (!youth) return
    const label = `${youth.first_name} ${youth.last_name}`
    openTab({
      id: `youth-profile-${youth.id}`,
      label,
      componentKey: 'youth-profile',
      params: { id: String(youth.id) },
    })
    setSearchInput('')
  }

  // Right-click context menu state
  const [contextMenu, setContextMenu] = useState<{
    mouseX: number
    mouseY: number
    tabId: string
  } | null>(null)

  const handleContextMenu = (e: React.MouseEvent, tabId: string) => {
    e.preventDefault()
    setContextMenu({ mouseX: e.clientX, mouseY: e.clientY, tabId })
  }

  const handleCloseContextMenu = () => setContextMenu(null)

  // Determine if context-menu tab is floating
  const contextTabWs = contextMenu ? windowStates.get(contextMenu.tabId) : undefined
  const contextTabIsFloating = contextTabWs && (contextTabWs.mode === 'floating' || contextTabWs.mode === 'minimized')

  return (
    <>
      <StartMenu open={startMenuOpen} onClose={() => setStartMenuOpen(false)} />

      <Box
        sx={{
          height: TASKBAR_HEIGHT,
          minHeight: TASKBAR_HEIGHT,
          display: 'flex',
          alignItems: 'center',
          bgcolor:
            muiTheme.palette.mode === 'light'
              ? muiTheme.palette.grey[100]
              : muiTheme.palette.grey[900],
          borderTop: `1px solid ${muiTheme.palette.divider}`,
          px: 0.5,
          gap: 0.25,
          overflow: 'hidden',
          position: 'relative',
          zIndex: (theme) => theme.zIndex.modal + 10,
          flexShrink: 0,
        }}
      >
        {/* Start button */}
        <Button
          onClick={() => setStartMenuOpen((prev) => !prev)}
          variant={startMenuOpen ? 'contained' : 'text'}
          size="small"
          startIcon={<AppsIcon />}
          sx={{
            minWidth: { xs: 44, sm: 80 },
            height: 34,
            borderRadius: 1,
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '0.8rem',
            flexShrink: 0,
            '& .MuiButton-startIcon': {
              mr: { xs: 0, sm: 1 },
            },
          }}
        >
          <Box sx={{ display: { xs: 'none', sm: 'inline' } }}>Start</Box>
        </Button>

        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

        {/* Tab buttons — scrollable */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.25,
            flex: 1,
            overflow: 'hidden',
          }}
        >
          {openTabs.map((tab) => {
            const entry = getRegistryEntry(tab.componentKey)
            const Icon = entry?.icon
            const isActive = tab.id === activeTabId
            const ws = windowStates.get(tab.id)
            const isFloating = ws && ws.mode === 'floating'
            const isMinimized = ws && ws.mode === 'minimized'

            const handleTabClick = () => {
              if (isMinimized) {
                restoreWindow(tab.id)
                activateTab(tab.id)
              } else if (isFloating) {
                bringToFront(tab.id)
                activateTab(tab.id)
              } else {
                activateTab(tab.id)
              }
            }

            return (
              <Tooltip key={tab.id} title={tab.label} enterDelay={600}>
                <Box
                  onContextMenu={(e) => handleContextMenu(e, tab.id)}
                  onClick={handleTabClick}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                    px: 1,
                    height: 32,
                    borderRadius: 1,
                    cursor: 'pointer',
                    flexShrink: 0,
                    maxWidth: 180,
                    bgcolor: isActive
                      ? muiTheme.palette.mode === 'light'
                        ? '#fff'
                        : muiTheme.palette.grey[800]
                      : 'transparent',
                    boxShadow: isActive
                      ? muiTheme.palette.mode === 'light'
                        ? '0 1px 3px rgba(0,0,0,0.12)'
                        : '0 1px 3px rgba(0,0,0,0.4)'
                      : 'none',
                    borderBottom: isActive
                      ? `2px solid ${muiTheme.palette.primary.main}`
                      : isFloating
                        ? `2px solid ${muiTheme.palette.info.main}`
                        : '2px solid transparent',
                    fontStyle: isMinimized ? 'italic' : 'normal',
                    opacity: isMinimized ? 0.55 : 1,
                    '&:hover': {
                      bgcolor:
                        muiTheme.palette.mode === 'light'
                          ? isActive
                            ? '#fff'
                            : muiTheme.palette.grey[200]
                          : isActive
                            ? muiTheme.palette.grey[800]
                            : muiTheme.palette.grey[800],
                    },
                    transition: 'background-color 0.15s, box-shadow 0.15s, opacity 0.15s',
                  }}
                >
                  {Icon && (
                    <Icon
                      sx={{
                        fontSize: 16,
                        color: isFloating
                          ? muiTheme.palette.info.main
                          : isActive
                            ? muiTheme.palette.primary.main
                            : muiTheme.palette.text.secondary,
                        flexShrink: 0,
                      }}
                    />
                  )}
                  <Typography
                    variant="body2"
                    noWrap
                    sx={{
                      fontSize: '0.75rem',
                      fontWeight: isActive ? 600 : 400,
                      color: isActive
                        ? muiTheme.palette.text.primary
                        : muiTheme.palette.text.secondary,
                      lineHeight: 1.2,
                    }}
                  >
                    {tab.label}
                  </Typography>
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation()
                      closeTab(tab.id)
                    }}
                    aria-label="Close tab"
                    sx={{
                      p: 0.25,
                      ml: 0.25,
                      opacity: isActive ? 0.7 : 0,
                      '&:hover': { opacity: 1, bgcolor: 'rgba(0,0,0,0.1)' },
                      transition: 'opacity 0.15s',
                      '.MuiBox-root:hover &': { opacity: 0.5 },
                    }}
                  >
                    <CloseIcon sx={{ fontSize: 14 }} />
                  </IconButton>
                </Box>
              </Tooltip>
            )
          })}
        </Box>

        {/* Tab count indicator — appears when approaching limit */}
        {openTabs.length >= 8 && (
          <Typography
            variant="caption"
            sx={{
              px: 0.75,
              py: 0.25,
              borderRadius: 1,
              fontSize: '0.65rem',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              bgcolor: openTabs.length >= 10
                ? muiTheme.palette.error.main
                : muiTheme.palette.warning.main,
              color: openTabs.length >= 10
                ? muiTheme.palette.error.contrastText
                : muiTheme.palette.warning.contrastText,
            }}
          >
            {openTabs.length}/10
          </Typography>
        )}

        {/* Youth search bar — right side */}
        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
        <Autocomplete<Youth>
          size="small"
          options={filteredYouth}
          getOptionLabel={(option) => `${option.first_name} ${option.last_name}`}
          value={null}
          inputValue={searchInput}
          onInputChange={(_, value) => setSearchInput(value)}
          onChange={handleYouthSelect}
          filterOptions={(x) => x}
          noOptionsText={searchInput.trim() ? 'No youth found' : 'Type to search…'}
          openOnFocus={false}
          open={searchInput.trim().length > 0 && filteredYouth.length > 0}
          slotProps={{
            popper: {
              placement: 'top-end',
              sx: { zIndex: (theme) => theme.zIndex.modal + 1 },
            },
          }}
          renderOption={(props, option) => (
            <Box component="li" {...props} key={option.id} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <PersonIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              <Typography variant="body2" noWrap>
                {option.first_name} {option.last_name}
              </Typography>
            </Box>
          )}
          renderInput={(params) => (
            <TextField
              {...params}
              placeholder="Search youth…"
              variant="outlined"
              InputProps={{
                ...params.InputProps,
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                width: { xs: 140, sm: 220 },
                '& .MuiOutlinedInput-root': {
                  height: 32,
                  fontSize: '0.8rem',
                  borderRadius: 1,
                },
              }}
            />
          )}
          sx={{ flexShrink: 0 }}
        />
      </Box>

      {/* Right-click context menu for tabs */}
      <Menu
        open={contextMenu !== null}
        onClose={handleCloseContextMenu}
        anchorReference="anchorPosition"
        anchorPosition={
          contextMenu ? { top: contextMenu.mouseY, left: contextMenu.mouseX } : undefined
        }
      >
        {/* Float / Dock toggle */}
        {contextTabIsFloating ? (
          <MenuItem
            onClick={() => {
              if (contextMenu) dockTab(contextMenu.tabId)
              handleCloseContextMenu()
            }}
          >
            <ListItemIcon><PushPinIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Dock to Tab</ListItemText>
          </MenuItem>
        ) : (
          <MenuItem
            onClick={() => {
              if (contextMenu) floatTab(contextMenu.tabId)
              handleCloseContextMenu()
            }}
          >
            <ListItemIcon><OpenInNewIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Float Window</ListItemText>
          </MenuItem>
        )}
        <MenuItem
          onClick={() => {
            if (contextMenu) {
              const ws = windowStates.get(contextMenu.tabId)
              if (ws && ws.mode === 'floating') {
                minimizeWindow(contextMenu.tabId)
              } else if (!ws || ws.mode === 'tabbed') {
                floatTab(contextMenu.tabId)
                // minimizeWindow is deferred to next render
                setTimeout(() => minimizeWindow(contextMenu.tabId), 0)
              } else if (ws.mode === 'minimized') {
                restoreWindow(contextMenu.tabId)
              }
            }
            handleCloseContextMenu()
          }}
        >
          <ListItemIcon><MinimizeIcon fontSize="small" /></ListItemIcon>
          <ListItemText>
            {contextTabWs?.mode === 'minimized' ? 'Restore' : 'Minimize'}
          </ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            if (contextMenu) closeTab(contextMenu.tabId)
            handleCloseContextMenu()
          }}
          disabled={!contextMenu}
        >
          Close Tab
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (contextMenu) closeOtherTabs(contextMenu.tabId)
            handleCloseContextMenu()
          }}
        >
          Close Other Tabs
        </MenuItem>
        <MenuItem
          onClick={() => {
            closeAllTabs()
            handleCloseContextMenu()
          }}
        >
          Close All Tabs
        </MenuItem>
        {floatingCount > 0 && [
          <Divider key="arrange-divider" />,
          <MenuItem
            key="cascade"
            onClick={() => {
              cascadeAll()
              handleCloseContextMenu()
            }}
          >
            <ListItemIcon><ViewStreamIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Cascade All Windows</ListItemText>
          </MenuItem>,
          <MenuItem
            key="tile"
            onClick={() => {
              tileAll()
              handleCloseContextMenu()
            }}
          >
            <ListItemIcon><GridViewIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Tile All Windows</ListItemText>
          </MenuItem>,
        ]}
      </Menu>
    </>
  )
}

export default Taskbar
