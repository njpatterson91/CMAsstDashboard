import React, { useContext, useState, useEffect, useCallback, useMemo } from 'react'
import {
  Box,
  Typography,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Divider,
} from '@mui/material'
import { useTheme as useMuiTheme } from '@mui/material/styles'
import WallpaperIcon from '@mui/icons-material/Wallpaper'
import { AuthContext } from '../context/AuthContext'
import { useTabContext } from '../context/TabContext'
import {
  getVisibleCategories,
  getRegistryEntry,
  categoryIcons,
  type TabRegistryEntry,
} from '../config/tabRegistry'
import WallpaperPicker from './WallpaperPicker'
import type { useWallpaper } from '../hooks/useWallpaper'

interface DesktopShortcut {
  componentKey: string
  label: string
}

const STORAGE_PREFIX = 'desktop-shortcuts'

function storageKey(email: string): string {
  return `${STORAGE_PREFIX}:${email}`
}

function loadShortcuts(email: string): DesktopShortcut[] {
  try {
    const raw = localStorage.getItem(storageKey(email))
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

interface DesktopIconsProps {
  wallpaper: ReturnType<typeof useWallpaper>
}

const DesktopIcons: React.FC<DesktopIconsProps> = ({ wallpaper }) => {
  const theme = useMuiTheme()
  const isDark = theme.palette.mode === 'dark'
  const authContext = useContext(AuthContext)
  const userEmail = authContext?.user?.email ?? ''
  const { openTab } = useTabContext()
  const [shortcuts, setShortcuts] = useState<DesktopShortcut[]>(() => loadShortcuts(userEmail))

  // Desktop background context menu
  const [bgMenu, setBgMenu] = useState<{ x: number; y: number } | null>(null)
  // Individual icon context menu
  const [iconMenu, setIconMenu] = useState<{ x: number; y: number; key: string } | null>(null)
  // Selected icon
  const [selected, setSelected] = useState<string | null>(null)
  // Wallpaper picker dialog
  const [wpPickerOpen, setWpPickerOpen] = useState(false)

  // Reload shortcuts when user changes
  useEffect(() => {
    setShortcuts(loadShortcuts(userEmail))
  }, [userEmail])

  // Persist to localStorage (per user)
  useEffect(() => {
    if (userEmail) {
      localStorage.setItem(storageKey(userEmail), JSON.stringify(shortcuts))
    }
  }, [shortcuts, userEmail])

  const categories = useMemo(() => getVisibleCategories(() => true), [])

  const handleOpen = useCallback(
    (key: string) => {
      const entry = getRegistryEntry(key)
      if (entry) {
        openTab({ componentKey: entry.key, label: entry.label })
      }
    },
    [openTab],
  )

  const addShortcut = useCallback((entry: TabRegistryEntry) => {
    setShortcuts((prev) => {
      if (prev.some((s) => s.componentKey === entry.key)) return prev
      return [...prev, { componentKey: entry.key, label: entry.label }]
    })
    setBgMenu(null)
  }, [])

  const removeShortcut = useCallback((key: string) => {
    setShortcuts((prev) => prev.filter((s) => s.componentKey !== key))
    setIconMenu(null)
  }, [])

  const handleBgContext = useCallback((e: React.MouseEvent) => {
    // Only trigger on the desktop grid background itself
    const target = e.target as HTMLElement
    if (target.closest('[data-desktop-icon]')) return
    e.preventDefault()
    setBgMenu({ x: e.clientX, y: e.clientY })
    setIconMenu(null)
  }, [])

  const handleIconContext = useCallback((e: React.MouseEvent, key: string) => {
    e.preventDefault()
    e.stopPropagation()
    setIconMenu({ x: e.clientX, y: e.clientY, key })
    setBgMenu(null)
    setSelected(key)
  }, [])

  return (
    <Box
      onContextMenu={handleBgContext}
      onClick={() => setSelected(null)}
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 1,
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, 90px)',
        gridAutoRows: 90,
        gap: 0.5,
        p: 2,
        alignContent: 'start',
        overflow: 'hidden',
      }}
    >
      {shortcuts.map((sc) => {
        const entry = getRegistryEntry(sc.componentKey)
        if (!entry) return null
        const Icon = entry.icon
        const isSelected = selected === sc.componentKey

        return (
          <Box
            key={sc.componentKey}
            data-desktop-icon
            onClick={(e) => {
              e.stopPropagation()
              setSelected(sc.componentKey)
            }}
            onDoubleClick={() => handleOpen(sc.componentKey)}
            onContextMenu={(e) => handleIconContext(e, sc.componentKey)}
            sx={{
              width: 80,
              height: 80,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              borderRadius: 1,
              border: isSelected
                ? `1px solid ${isDark ? 'rgba(144,202,249,0.5)' : 'rgba(25,118,210,0.4)'}`
                : '1px solid transparent',
              backgroundColor: isSelected
                ? isDark
                  ? 'rgba(144,202,249,0.1)'
                  : 'rgba(25,118,210,0.08)'
                : 'transparent',
              '&:hover': {
                backgroundColor: isDark
                  ? 'rgba(144,202,249,0.06)'
                  : 'rgba(25,118,210,0.04)',
              },
              userSelect: 'none',
            }}
          >
            <Icon
              sx={{
                fontSize: 36,
                color: isDark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.7)',
                mb: 0.5,
              }}
            />
            <Typography
              variant="caption"
              sx={{
                fontSize: '0.65rem',
                lineHeight: 1.2,
                textAlign: 'center',
                color: isDark ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.75)',
                textShadow: isDark
                  ? '0 1px 3px rgba(0,0,0,0.8)'
                  : '0 1px 2px rgba(255,255,255,0.8)',
                maxWidth: 75,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
              }}
            >
              {sc.label}
            </Typography>
          </Box>
        )
      })}

      {/* ─── Desktop Background Context Menu: Add Shortcut ─── */}
      <Menu
        open={bgMenu !== null}
        onClose={() => setBgMenu(null)}
        anchorReference="anchorPosition"
        anchorPosition={bgMenu ? { top: bgMenu.y, left: bgMenu.x } : undefined}
        slotProps={{ paper: { sx: { maxHeight: 420, minWidth: 220 } } }}
      >
        <MenuItem
          onClick={() => { setBgMenu(null); setWpPickerOpen(true) }}
          sx={{ minHeight: 32 }}
        >
          <ListItemIcon sx={{ minWidth: 28 }}>
            <WallpaperIcon fontSize="small" sx={{ fontSize: 16 }} />
          </ListItemIcon>
          <ListItemText primaryTypographyProps={{ fontSize: '0.82rem' }}>
            Change Wallpaper
          </ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem disabled sx={{ opacity: 0.6, fontSize: '0.7rem', fontWeight: 700, minHeight: 24 }}>
          ADD SHORTCUT
        </MenuItem>
        <Divider />
        {categories.map((cat) => {
          const CatIcon = categoryIcons[cat.category]
          // Filter out parameterized entries (they need runtime params)
          const entries = cat.entries.filter((e) => !e.parameterized)
          if (entries.length === 0) return null

          return (
            <React.Fragment key={cat.category}>
              <MenuItem disabled sx={{ opacity: 0.7, fontSize: '0.7rem', fontWeight: 700, minHeight: 28, mt: 0.5 }}>
                <ListItemIcon sx={{ minWidth: 28 }}>
                  <CatIcon fontSize="small" sx={{ fontSize: 16 }} />
                </ListItemIcon>
                {cat.category}
              </MenuItem>
              {entries.map((entry) => (
                <MenuItem
                  key={entry.key}
                  onClick={() => addShortcut(entry)}
                  disabled={shortcuts.some((s) => s.componentKey === entry.key)}
                  sx={{ pl: 5, minHeight: 32 }}
                >
                  <ListItemIcon sx={{ minWidth: 28 }}>
                    <entry.icon fontSize="small" sx={{ fontSize: 16 }} />
                  </ListItemIcon>
                  <ListItemText primaryTypographyProps={{ fontSize: '0.82rem' }}>
                    {entry.label}
                  </ListItemText>
                </MenuItem>
              ))}
            </React.Fragment>
          )
        })}
      </Menu>

      {/* ─── Icon Right-Click Context Menu ─── */}
      <Menu
        open={iconMenu !== null}
        onClose={() => setIconMenu(null)}
        anchorReference="anchorPosition"
        anchorPosition={iconMenu ? { top: iconMenu.y, left: iconMenu.x } : undefined}
      >
        <MenuItem
          onClick={() => {
            if (iconMenu) handleOpen(iconMenu.key)
            setIconMenu(null)
          }}
        >
          <ListItemText>Open</ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            if (iconMenu) removeShortcut(iconMenu.key)
          }}
        >
          <ListItemText>Remove from Desktop</ListItemText>
        </MenuItem>
      </Menu>

      {/* ─── Wallpaper Picker Dialog ─── */}
      <WallpaperPicker
        open={wpPickerOpen}
        onClose={() => setWpPickerOpen(false)}
        currentId={wallpaper.wallpaperId}
        customUrl={wallpaper.customUrl}
        onSelect={wallpaper.setWallpaper}
      />
    </Box>
  )
}

export default DesktopIcons
