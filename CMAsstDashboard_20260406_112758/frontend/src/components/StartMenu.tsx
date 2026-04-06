import React, { useContext, useMemo, useState } from 'react'
import {
  Box,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Paper,
  Fade,
  Avatar,
  InputBase,
  IconButton,
  Menu,
  MenuItem,
} from '@mui/material'
import { useTheme as useMuiTheme } from '@mui/material/styles'
import SearchIcon from '@mui/icons-material/Search'
import HistoryIcon from '@mui/icons-material/History'
import LogoutIcon from '@mui/icons-material/Logout'
import PaletteIcon from '@mui/icons-material/Palette'
import CheckIcon from '@mui/icons-material/Check'
import { AuthContext } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useTabContext } from '../context/TabContext'
import { getVisibleCategories, categoryIcons, getRegistryEntry } from '../config/tabRegistry'
import type { TabRegistryEntry } from '../config/tabRegistry'

interface StartMenuProps {
  open: boolean
  onClose: () => void
}

const MENU_WIDTH = 320
const MENU_HEIGHT = 520

const StartMenu: React.FC<StartMenuProps> = ({ open, onClose }) => {
  const muiTheme = useMuiTheme()
  const authContext = useContext(AuthContext)
  const { openTab, recentTabs } = useTabContext()
  const { themeId, themes, setThemeId } = useTheme()

  const [search, setSearch] = React.useState('')
  const [themeAnchor, setThemeAnchor] = useState<null | HTMLElement>(null)

  const hasFeature = authContext?.hasFeature ?? (() => true)
  const user = authContext?.user || { email: 'guest@demo.com', role: 'guest' }

  const categories = useMemo(() => getVisibleCategories(hasFeature), [hasFeature])

  const handleOpenTab = (entry: TabRegistryEntry) => {
    openTab({
      label: entry.label,
      componentKey: entry.key,
    })
    onClose()
  }

  const handleLogout = () => {
    onClose()
    authContext?.logout?.()
  }

  // Simple fuzzy match: every character of the query appears in order in the target
  const fuzzyMatch = (target: string, query: string): boolean => {
    let qi = 0
    for (let i = 0; i < target.length && qi < query.length; i++) {
      if (target[i] === query[qi]) qi++
    }
    return qi === query.length
  }

  // Filtered entries for search — exact substring matches first, then fuzzy
  const filtered = useMemo(() => {
    if (!search.trim()) return null
    const q = search.toLowerCase()
    const all = categories.flatMap((c) => c.entries)
    const exact = all.filter((e) => e.label.toLowerCase().includes(q))
    const fuzzy = all.filter(
      (e) => !e.label.toLowerCase().includes(q) && fuzzyMatch(e.label.toLowerCase(), q),
    )
    return [...exact, ...fuzzy]
  }, [search, categories])

  if (!open) return null

  return (
    <>
      {/* Backdrop */}
      <Box
        onClick={onClose}
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: (theme) => theme.zIndex.modal + 9,
        }}
      />

      <Fade in={open}>
        <Paper
          elevation={16}
          sx={{
            position: 'fixed',
            bottom: { xs: 0, sm: 48 },
            left: 0,
            width: { xs: '100%', sm: MENU_WIDTH },
            height: { xs: '80vh', sm: MENU_HEIGHT },
            zIndex: (theme) => theme.zIndex.modal + 10,
            display: 'flex',
            flexDirection: 'column',
            borderRadius: { xs: '12px 12px 0 0', sm: '0 12px 0 0' },
            overflow: 'hidden',
            bgcolor: muiTheme.palette.background.paper,
          }}
        >
          {/* Search bar */}
          <Box
            sx={{
              px: 1.5,
              py: 1,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              borderBottom: `1px solid ${muiTheme.palette.divider}`,
            }}
          >
            <SearchIcon sx={{ color: muiTheme.palette.text.secondary }} />
            <InputBase
              autoFocus
              placeholder="Search pages…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ flex: 1, fontSize: '0.9rem' }}
            />
          </Box>

          {/* Scrollable content */}
          <Box sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
            {filtered ? (
              // Search results mode
              <List dense disablePadding>
                {filtered.length === 0 && (
                  <Box sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="body2" color="text.secondary">
                      No results found
                    </Typography>
                  </Box>
                )}
                {filtered.map((entry) => {
                  const Icon = entry.icon
                  return (
                    <ListItemButton
                      key={entry.key}
                      onClick={() => handleOpenTab(entry)}
                      sx={{ py: 0.75 }}
                    >
                      <ListItemIcon sx={{ minWidth: 36 }}>
                        <Icon fontSize="small" />
                      </ListItemIcon>
                      <ListItemText
                        primary={entry.label}
                        primaryTypographyProps={{ fontSize: '0.85rem' }}
                      />
                    </ListItemButton>
                  )
                })}
              </List>
            ) : (
              // Category browse mode
              <>
                {/* Recent tabs section */}
                {recentTabs.length > 0 && (
                  <Box>
                    <Box
                      sx={{
                        px: 1.5,
                        pt: 1.5,
                        pb: 0.5,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.75,
                      }}
                    >
                      <HistoryIcon
                        sx={{ fontSize: 16, color: muiTheme.palette.text.secondary }}
                      />
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: 0.8,
                          color: muiTheme.palette.text.secondary,
                        }}
                      >
                        Recent
                      </Typography>
                    </Box>
                    <List dense disablePadding>
                      {recentTabs.map((recent) => {
                        const entry = getRegistryEntry(recent.componentKey)
                        const Icon = entry?.icon
                        return (
                          <ListItemButton
                            key={recent.componentKey}
                            onClick={() => {
                              openTab({ label: recent.label, componentKey: recent.componentKey })
                              onClose()
                            }}
                            sx={{
                              py: 0.5,
                              pl: 2.5,
                              '&:hover': {
                                bgcolor:
                                  muiTheme.palette.mode === 'light'
                                    ? 'rgba(25, 118, 210, 0.08)'
                                    : 'rgba(25, 118, 210, 0.16)',
                              },
                            }}
                          >
                            {Icon && (
                              <ListItemIcon sx={{ minWidth: 32 }}>
                                <Icon fontSize="small" />
                              </ListItemIcon>
                            )}
                            <ListItemText
                              primary={recent.label}
                              primaryTypographyProps={{ fontSize: '0.85rem' }}
                            />
                          </ListItemButton>
                        )
                      })}
                    </List>
                    <Divider sx={{ mx: 1 }} />
                  </Box>
                )}

                {categories.map(({ category, entries }) => {
                const CategoryIcon = categoryIcons[category]
                return (
                  <Box key={category}>
                    <Box
                      sx={{
                        px: 1.5,
                        pt: 1.5,
                        pb: 0.5,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.75,
                      }}
                    >
                      <CategoryIcon
                        sx={{ fontSize: 16, color: muiTheme.palette.primary.main }}
                      />
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: 0.8,
                          color: muiTheme.palette.primary.main,
                        }}
                      >
                        {category}
                      </Typography>
                    </Box>
                    <List dense disablePadding>
                      {entries.map((entry) => {
                        const Icon = entry.icon
                        return (
                          <ListItemButton
                            key={entry.key}
                            onClick={() => handleOpenTab(entry)}
                            sx={{
                              py: 0.5,
                              pl: 2.5,
                              '&:hover': {
                                bgcolor:
                                  muiTheme.palette.mode === 'light'
                                    ? 'rgba(25, 118, 210, 0.08)'
                                    : 'rgba(25, 118, 210, 0.16)',
                              },
                            }}
                          >
                            <ListItemIcon sx={{ minWidth: 32 }}>
                              <Icon fontSize="small" />
                            </ListItemIcon>
                            <ListItemText
                              primary={entry.label}
                              primaryTypographyProps={{ fontSize: '0.85rem' }}
                            />
                          </ListItemButton>
                        )
                      })}
                    </List>
                    <Divider sx={{ mx: 1 }} />
                  </Box>
                )
              })}
              </>
            )}
          </Box>

          {/* User footer */}
          <Box
            sx={{
              px: 1.5,
              py: 1,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              borderTop: `1px solid ${muiTheme.palette.divider}`,
              bgcolor:
                muiTheme.palette.mode === 'light'
                  ? 'rgba(0,0,0,0.02)'
                  : 'rgba(255,255,255,0.03)',
            }}
          >
            <Avatar sx={{ width: 28, height: 28, fontSize: '0.8rem', bgcolor: muiTheme.palette.primary.dark }}>
              {user?.email?.charAt(0).toUpperCase()}
            </Avatar>
            <Typography variant="body2" sx={{ flex: 1, fontSize: '0.8rem' }} noWrap>
              {user?.email}
            </Typography>
            <IconButton
              size="small"
              onClick={(e) => setThemeAnchor(e.currentTarget)}
              title="Change theme"
              aria-label="Change theme"
            >
              <PaletteIcon fontSize="small" />
            </IconButton>
            <IconButton size="small" onClick={handleLogout} title="Logout" aria-label="Logout">
              <LogoutIcon fontSize="small" />
            </IconButton>
          </Box>

          {/* Theme picker menu */}
          <Menu
            anchorEl={themeAnchor}
            open={Boolean(themeAnchor)}
            onClose={() => setThemeAnchor(null)}
            anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            slotProps={{ paper: { sx: { maxHeight: 400, width: 220 } } }}
            sx={{ zIndex: (theme) => theme.zIndex.modal + 11 }}
          >
            <MenuItem disabled>
              <Typography variant="caption" fontWeight={700}>LIGHT THEMES</Typography>
            </MenuItem>
            {themes.filter((t) => t.mode === 'light').map((t) => (
              <MenuItem
                key={t.id}
                selected={t.id === themeId}
                onClick={() => { setThemeId(t.id); setThemeAnchor(null) }}
                dense
              >
                <ListItemIcon sx={{ minWidth: 28 }}>
                  <Box
                    sx={{
                      width: 16,
                      height: 16,
                      borderRadius: '50%',
                      bgcolor: t.swatch,
                      border: '2px solid',
                      borderColor: t.id === themeId ? 'text.primary' : 'transparent',
                    }}
                  />
                </ListItemIcon>
                <ListItemText>{t.label}</ListItemText>
                {t.id === themeId && <CheckIcon fontSize="small" color="primary" />}
              </MenuItem>
            ))}
            <Divider />
            <MenuItem disabled>
              <Typography variant="caption" fontWeight={700}>DARK THEMES</Typography>
            </MenuItem>
            {themes.filter((t) => t.mode === 'dark').map((t) => (
              <MenuItem
                key={t.id}
                selected={t.id === themeId}
                onClick={() => { setThemeId(t.id); setThemeAnchor(null) }}
                dense
              >
                <ListItemIcon sx={{ minWidth: 28 }}>
                  <Box
                    sx={{
                      width: 16,
                      height: 16,
                      borderRadius: '50%',
                      bgcolor: t.swatch,
                      border: '2px solid',
                      borderColor: t.id === themeId ? 'text.primary' : 'transparent',
                    }}
                  />
                </ListItemIcon>
                <ListItemText>{t.label}</ListItemText>
                {t.id === themeId && <CheckIcon fontSize="small" color="primary" />}
              </MenuItem>
            ))}
          </Menu>
        </Paper>
      </Fade>
    </>
  )
}

export default StartMenu
