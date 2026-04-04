import React, { useCallback, useRef } from 'react'
import { Rnd } from 'react-rnd'
import { Box, IconButton, Typography } from '@mui/material'
import { useTheme as useMuiTheme } from '@mui/material/styles'
import CloseIcon from '@mui/icons-material/Close'
import MinimizeIcon from '@mui/icons-material/Minimize'
import CropSquareIcon from '@mui/icons-material/CropSquare'
import FilterNoneIcon from '@mui/icons-material/FilterNone'
import PushPinIcon from '@mui/icons-material/PushPin'
import { useWindowContext, type WindowState } from '../context/WindowContext'
import { useTabContext } from '../context/TabContext'
import { getRegistryEntry } from '../config/tabRegistry'

const TITLE_BAR_HEIGHT = 32
const DRAG_HANDLE_CLASS = 'floating-window-titlebar'

interface FloatingWindowProps {
  tabId: string
  tabLabel: string
  componentKey: string
  windowState: WindowState
  children: React.ReactNode
}

const FloatingWindow: React.FC<FloatingWindowProps> = ({
  tabId,
  tabLabel,
  componentKey,
  windowState,
  children,
}) => {
  const muiTheme = useMuiTheme()
  const { closeTab } = useTabContext()
  const {
    dockTab,
    minimizeWindow,
    toggleMaximize,
    bringToFront,
    updateWindowBounds,
  } = useWindowContext()
  const rndRef = useRef<Rnd>(null)

  const entry = getRegistryEntry(componentKey)
  const Icon = entry?.icon
  const isDark = muiTheme.palette.mode === 'dark'
  const isMaximized = windowState.maximized

  const handleMouseDown = useCallback(() => {
    bringToFront(tabId)
  }, [bringToFront, tabId])

  const handleDragStop = useCallback((_: unknown, d: { x: number; y: number }) => {
    updateWindowBounds(tabId, { x: d.x, y: d.y })
  }, [updateWindowBounds, tabId])

  const handleResizeStop = useCallback(
    (
      _e: unknown,
      _direction: unknown,
      ref: HTMLElement,
      _delta: unknown,
      position: { x: number; y: number },
    ) => {
      updateWindowBounds(tabId, {
        x: position.x,
        y: position.y,
        width: ref.offsetWidth,
        height: ref.offsetHeight,
      })
    },
    [updateWindowBounds, tabId],
  )

  const handleTitleBarDoubleClick = useCallback(() => {
    toggleMaximize(tabId)
  }, [toggleMaximize, tabId])

  const titleBarBg = isDark
    ? muiTheme.palette.grey[800]
    : muiTheme.palette.primary.main

  const titleBarColor = isDark
    ? muiTheme.palette.grey[100]
    : muiTheme.palette.primary.contrastText

  return (
    <Rnd
      ref={rndRef}
      position={isMaximized ? { x: 0, y: 0 } : { x: windowState.x, y: windowState.y }}
      size={
        isMaximized
          ? { width: '100%', height: '100%' }
          : { width: windowState.width, height: windowState.height }
      }
      style={{
        zIndex: windowState.zIndex,
        display: windowState.mode === 'minimized' ? 'none' : undefined,
      }}
      minWidth={300}
      minHeight={200}
      bounds="parent"
      dragHandleClassName={DRAG_HANDLE_CLASS}
      disableDragging={isMaximized}
      enableResizing={!isMaximized}
      onMouseDown={handleMouseDown}
      onDragStop={handleDragStop}
      onResizeStop={handleResizeStop}
      cancel=".window-btn"
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          borderRadius: isMaximized ? 0 : '6px',
          overflow: 'hidden',
          boxShadow: isDark
            ? '0 4px 24px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.06)'
            : '0 4px 24px rgba(0,0,0,0.18), 0 0 0 1px rgba(0,0,0,0.06)',
        }}
      >
        {/* ─── Title Bar ─── */}
        <Box
          className={DRAG_HANDLE_CLASS}
          onDoubleClick={handleTitleBarDoubleClick}
          sx={{
            height: TITLE_BAR_HEIGHT,
            minHeight: TITLE_BAR_HEIGHT,
            display: 'flex',
            alignItems: 'center',
            bgcolor: titleBarBg,
            color: titleBarColor,
            px: 1,
            gap: 0.5,
            cursor: isMaximized ? 'default' : 'grab',
            userSelect: 'none',
            '&:active': {
              cursor: isMaximized ? 'default' : 'grabbing',
            },
          }}
        >
          {Icon && <Icon sx={{ fontSize: 16 }} />}
          <Typography
            variant="body2"
            noWrap
            sx={{ flex: 1, fontSize: '0.75rem', fontWeight: 600, lineHeight: 1 }}
          >
            {tabLabel}
          </Typography>

          {/* Window control buttons */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
            {/* Dock to tab */}
            <IconButton
              className="window-btn"
              size="small"
              onClick={() => dockTab(tabId)}
              title="Dock to tab"
              sx={{ p: 0.25, color: 'inherit', opacity: 0.7, '&:hover': { opacity: 1 } }}
            >
              <PushPinIcon sx={{ fontSize: 14 }} />
            </IconButton>

            {/* Minimize */}
            <IconButton
              className="window-btn"
              size="small"
              onClick={() => minimizeWindow(tabId)}
              title="Minimize"
              sx={{ p: 0.25, color: 'inherit', opacity: 0.7, '&:hover': { opacity: 1 } }}
            >
              <MinimizeIcon sx={{ fontSize: 14 }} />
            </IconButton>

            {/* Maximize / Restore */}
            <IconButton
              className="window-btn"
              size="small"
              onClick={() => toggleMaximize(tabId)}
              title={isMaximized ? 'Restore' : 'Maximize'}
              sx={{ p: 0.25, color: 'inherit', opacity: 0.7, '&:hover': { opacity: 1 } }}
            >
              {isMaximized ? (
                <FilterNoneIcon sx={{ fontSize: 13 }} />
              ) : (
                <CropSquareIcon sx={{ fontSize: 14 }} />
              )}
            </IconButton>

            {/* Close */}
            <IconButton
              className="window-btn"
              size="small"
              onClick={() => closeTab(tabId)}
              title="Close"
              sx={{
                p: 0.25,
                color: 'inherit',
                opacity: 0.7,
                '&:hover': {
                  opacity: 1,
                  bgcolor: 'rgba(255,0,0,0.3)',
                },
              }}
            >
              <CloseIcon sx={{ fontSize: 14 }} />
            </IconButton>
          </Box>
        </Box>

        {/* ─── Window Content ─── */}
        <Box
          sx={{
            flex: 1,
            overflow: 'auto',
            bgcolor: muiTheme.palette.background.default,
            px: { xs: 2, sm: 3, md: 4 },
            py: { xs: 2, sm: 3 },
          }}
        >
          {children}
        </Box>
      </Box>
    </Rnd>
  )
}

export default FloatingWindow
