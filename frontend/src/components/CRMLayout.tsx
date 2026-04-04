import React from 'react'
import {
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  Table,
  TableBody,
  TableRow,
  TableCell,
} from '@mui/material'
import Taskbar from './Taskbar'
import TabPanelContainer from './TabPanelContainer'
import WindowLayer from './WindowLayer'
import DesktopIcons from './DesktopIcons'
import QuickNotes from './QuickNotes'
import SpotlightSearch from './SpotlightSearch'
import { useGlobalShortcuts, SHORTCUTS } from '../hooks/useGlobalShortcuts'
import { useWallpaper } from '../hooks/useWallpaper'

/**
 * CRM-style layout: full-bleed window content → Taskbar at bottom.
 */
const CRMLayout: React.FC = () => {
  const shortcutsHelp = useGlobalShortcuts()
  const wallpaper = useWallpaper()
  const [spotlightOpen, setSpotlightOpen] = React.useState(false)

  React.useEffect(() => {
    const handler = () => setSpotlightOpen((prev) => !prev)
    window.addEventListener('spotlight-toggle', handler)
    return () => window.removeEventListener('spotlight-toggle', handler)
  }, [])

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100dvh',
        width: '100vw',
        overflow: 'hidden',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {/* ─── Skip to Content Link (A11Y) ─── */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* ─── Tab Content (fills remaining space) ─── */}
      <Box id="main-content" sx={{ flex: 1, overflow: 'hidden', minHeight: 0, position: 'relative', background: wallpaper.cssBackground }}>
        <TabPanelContainer />
        <DesktopIcons wallpaper={wallpaper} />
        <WindowLayer />
      </Box>

      {/* ─── Taskbar (fixed at bottom) ─── */}
      <Taskbar />

      {/* ─── Floating Quick Notes (above taskbar) ─── */}
      <QuickNotes />

      {/* ─── Spotlight Search (Ctrl/Cmd+K) ─── */}
      <SpotlightSearch open={spotlightOpen} onClose={() => setSpotlightOpen(false)} />

      {/* ─── Keyboard Shortcuts Help Dialog ─── */}
      <Dialog open={shortcutsHelp.open} onClose={shortcutsHelp.onClose} maxWidth="xs" fullWidth>
        <DialogTitle>Keyboard Shortcuts</DialogTitle>
        <DialogContent>
          <Table size="small">
            <TableBody>
              {SHORTCUTS.map((s) => (
                <TableRow key={s.keys}>
                  <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600, whiteSpace: 'nowrap' }}>{s.keys}</TableCell>
                  <TableCell>{s.description}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
      </Dialog>
    </Box>
  )
}

export default CRMLayout
