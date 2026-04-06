import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import {
  Dialog,
  Box,
  InputBase,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Chip,
  CircularProgress,
  Divider,
} from '@mui/material'
import { useTheme as useMuiTheme, alpha } from '@mui/material/styles'
import SearchIcon from '@mui/icons-material/Search'
import PersonIcon from '@mui/icons-material/Person'
import MenuBookIcon from '@mui/icons-material/MenuBook'
import AppsIcon from '@mui/icons-material/Apps'
import { useTabContext } from '../context/TabContext'
import { useYouth } from '../hooks/queries/useYouth'
import { apiClient } from '../services/api'
import {
  getVisibleCategories,
  categoryIcons,
} from '../config/tabRegistry'
import type { KBSearchHit } from '../types'

/* ────────────────────────────────────────────────────────── */
/*  Types                                                     */
/* ────────────────────────────────────────────────────────── */

interface SearchResult {
  id: string
  type: 'page' | 'youth' | 'kb'
  label: string
  subLabel?: string
  icon: React.ReactNode
  action: () => void
}

interface SpotlightSearchProps {
  open: boolean
  onClose: () => void
}

/* ────────────────────────────────────────────────────────── */
/*  Component                                                 */
/* ────────────────────────────────────────────────────────── */

const SpotlightSearch: React.FC<SpotlightSearchProps> = ({ open, onClose }) => {
  const theme = useMuiTheme()
  const isDark = theme.palette.mode === 'dark'
  const { openTab } = useTabContext()
  const inputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [kbResults, setKbResults] = useState<KBSearchHit[]>([])
  const [kbLoading, setKbLoading] = useState(false)

  // Youth data (already cached by React Query)
  const { data: allYouth = [] } = useYouth()

  // Registry pages
  const allPages = useMemo(() => {
    const cats = getVisibleCategories(() => true)
    return cats.flatMap((c) => c.entries)
  }, [])

  // ─── Focus input on open ───────────────────────────────
  useEffect(() => {
    if (open) {
      setQuery('')
      setSelectedIdx(0)
      setKbResults([])
      // Small delay so the dialog mounts first
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  // ─── Debounced KB search ───────────────────────────────
  useEffect(() => {
    if (!open) return
    const q = query.trim()
    if (q.length < 2) {
      setKbResults([])
      return
    }

    const timer = setTimeout(async () => {
      setKbLoading(true)
      try {
        const res = await apiClient.searchKBArticles({ q, status: 'published', limit: 5 })
        setKbResults(res.data.hits ?? [])
      } catch {
        setKbResults([])
      } finally {
        setKbLoading(false)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [query, open])

  // ─── Build unified results ─────────────────────────────
  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const out: SearchResult[] = []

    // Pages (tab registry) — client-side filter
    const pageMatches = allPages
      .filter((p) => p.label.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      .slice(0, 6)

    for (const p of pageMatches) {
      const CatIcon = categoryIcons[p.category]
      out.push({
        id: `page-${p.key}`,
        type: 'page',
        label: p.label,
        subLabel: p.category,
        icon: <CatIcon fontSize="small" />,
        action: () => {
          if (!p.parameterized) {
            openTab({ componentKey: p.key, label: p.label })
          }
        },
      })
    }

    // Youth — client-side filter
    const youthMatches = allYouth
      .filter((y) => {
        const name = `${y.first_name} ${y.last_name}`.toLowerCase()
        return name.includes(q) || y.first_name.toLowerCase().includes(q) || y.last_name.toLowerCase().includes(q)
      })
      .slice(0, 8)

    for (const y of youthMatches) {
      const status = y.status === 0 ? 'Active' : 'Dismissed'
      out.push({
        id: `youth-${y.id}`,
        type: 'youth',
        label: `${y.first_name} ${y.last_name}`,
        subLabel: `Youth · ${status}${y.current_phase ? ` · Phase ${y.current_phase}` : ''}`,
        icon: <PersonIcon fontSize="small" />,
        action: () => {
          openTab({
            id: `youth-profile-${y.id}`,
            label: `${y.first_name} ${y.last_name}`,
            componentKey: 'youth-profile',
            params: { id: String(y.id) },
          })
        },
      })
    }

    // KB articles — server-side results
    for (const hit of kbResults) {
      out.push({
        id: `kb-${hit.id}`,
        type: 'kb',
        label: hit.title,
        subLabel: hit.category_name ? `KB · ${hit.category_name}` : 'Knowledge Base',
        icon: <MenuBookIcon fontSize="small" />,
        action: () => {
          openTab({
            id: `kb-article-${hit.slug}`,
            label: hit.title,
            componentKey: 'kb-article-view',
            params: { slug: hit.slug },
          })
        },
      })
    }

    return out
  }, [query, allPages, allYouth, kbResults, openTab])

  // Reset selection on results change
  useEffect(() => {
    setSelectedIdx(0)
  }, [results.length])

  // ─── Keyboard nav ──────────────────────────────────────
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIdx((i) => Math.min(i + 1, results.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIdx((i) => Math.max(i - 1, 0))
      } else if (e.key === 'Enter' && results[selectedIdx]) {
        e.preventDefault()
        results[selectedIdx].action()
        onClose()
      } else if (e.key === 'Escape') {
        onClose()
      }
    },
    [results, selectedIdx, onClose],
  )

  // Group results by type for section headers
  const grouped = useMemo(() => {
    const sections: { type: string; label: string; items: SearchResult[] }[] = []
    const pages = results.filter((r) => r.type === 'page')
    const youth = results.filter((r) => r.type === 'youth')
    const kb = results.filter((r) => r.type === 'kb')
    if (pages.length) sections.push({ type: 'page', label: 'Pages', items: pages })
    if (youth.length) sections.push({ type: 'youth', label: 'Youth', items: youth })
    if (kb.length) sections.push({ type: 'kb', label: 'Knowledge Base', items: kb })
    return sections
  }, [results])

  // Flat index helper
  let flatIndex = -1

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        backdrop: { sx: { backgroundColor: alpha('#000', 0.5), backdropFilter: 'blur(4px)' } },
      }}
      PaperProps={{
        sx: {
          borderRadius: 3,
          overflow: 'hidden',
          position: 'fixed',
          top: '18%',
          m: 0,
          maxHeight: '60vh',
        },
      }}
      sx={{ zIndex: (t) => t.zIndex.modal + 20 }}
    >
      {/* ─── Search input ──────────────────────────────── */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          px: 2,
          py: 1.5,
          borderBottom: `1px solid ${theme.palette.divider}`,
        }}
      >
        <SearchIcon sx={{ mr: 1.5, opacity: 0.5, fontSize: 22 }} />
        <InputBase
          inputRef={inputRef}
          fullWidth
          placeholder="Search youth, pages, knowledge base…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          sx={{ fontSize: '1.05rem' }}
        />
        {kbLoading && <CircularProgress size={18} sx={{ ml: 1 }} />}
        <Chip
          label="ESC"
          size="small"
          variant="outlined"
          sx={{ ml: 1, fontSize: '0.65rem', height: 22, opacity: 0.5 }}
        />
      </Box>

      {/* ─── Results ───────────────────────────────────── */}
      {query.trim().length > 0 && (
        <List dense sx={{ py: 0.5, maxHeight: 'calc(60vh - 60px)', overflow: 'auto' }}>
          {grouped.length === 0 && !kbLoading && (
            <Box sx={{ py: 4, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                No results for "{query}"
              </Typography>
            </Box>
          )}

          {grouped.map((section, sIdx) => (
            <React.Fragment key={section.type}>
              {sIdx > 0 && <Divider sx={{ my: 0.5 }} />}
              <Typography
                variant="caption"
                sx={{
                  px: 2,
                  py: 0.5,
                  display: 'block',
                  fontWeight: 700,
                  fontSize: '0.65rem',
                  opacity: 0.5,
                  textTransform: 'uppercase',
                  letterSpacing: 0.8,
                }}
              >
                {section.label}
              </Typography>
              {section.items.map((item) => {
                flatIndex++
                const idx = flatIndex
                return (
                  <ListItemButton
                    key={item.id}
                    selected={idx === selectedIdx}
                    onClick={() => {
                      item.action()
                      onClose()
                    }}
                    onMouseEnter={() => setSelectedIdx(idx)}
                    sx={{
                      py: 0.75,
                      px: 2,
                      borderRadius: 1,
                      mx: 0.5,
                      '&.Mui-selected': {
                        backgroundColor: isDark
                          ? alpha(theme.palette.primary.main, 0.15)
                          : alpha(theme.palette.primary.main, 0.08),
                      },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 34, color: 'text.secondary' }}>
                      {item.icon}
                    </ListItemIcon>
                    <ListItemText
                      primary={item.label}
                      secondary={item.subLabel}
                      primaryTypographyProps={{ fontSize: '0.88rem', fontWeight: 500 }}
                      secondaryTypographyProps={{ fontSize: '0.72rem' }}
                    />
                    {idx === selectedIdx && (
                      <Chip
                        label="↵"
                        size="small"
                        variant="outlined"
                        sx={{ fontSize: '0.7rem', height: 20, opacity: 0.4, ml: 1 }}
                      />
                    )}
                  </ListItemButton>
                )
              })}
            </React.Fragment>
          ))}
        </List>
      )}

      {/* ─── Empty state hint ──────────────────────────── */}
      {query.trim().length === 0 && (
        <Box sx={{ py: 3, textAlign: 'center' }}>
          <AppsIcon sx={{ fontSize: 32, opacity: 0.2, mb: 1 }} />
          <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.82rem' }}>
            Type to search youth, pages, and knowledge base
          </Typography>
        </Box>
      )}
    </Dialog>
  )
}

export default SpotlightSearch
