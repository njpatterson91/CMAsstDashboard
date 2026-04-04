import React, { useState, useCallback, useEffect } from 'react'
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Stack,
  Alert,
  Tooltip,
  IconButton,
  Autocomplete,
  Tabs,
  Tab,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  Collapse,
} from '@mui/material'
import {
  AccountTree as TreeIcon,
  ContentCopy as CopyIcon,
  Clear as ClearIcon,
  PlayArrow as ParseIcon,
  Save as SaveIcon,
  History as HistoryIcon,
  Delete as DeleteIcon,
  Folder as FolderIcon,
  Visibility as ViewIcon,
} from '@mui/icons-material'
import { apiClient } from '../services/api'
import { useSnackbar } from '../context/SnackbarContext'
import type { Youth } from '../types'
import TreeBranch from '../components/TreeBranch'
import type { TreeNode } from '../components/TreeBranch'

// ─── Types ──────────────────────────────────────────────────────

interface FolderSnapshotSummary {
  id: number
  youth_id: number
  label: string | null
  date_created: string
  path_count: number
}

interface FolderSnapshotFull {
  id: number
  youth_id: number
  label: string | null
  raw_paths: string
  tree_json: string
  date_created: string
}

// ─── Tree-building logic ────────────────────────────────────────

function buildTree(paths: string[]): TreeNode {
  const tree: TreeNode = {}
  for (const raw of paths) {
    // Strip quotes and whitespace
    const trimmed = raw.trim().replace(/^"+|"+$/g, '')
    if (!trimmed) continue
    const normalized = trimmed.replace(/\\/g, '/')
    const parts = normalized.split('/').filter(Boolean)
    let current = tree
    for (const part of parts) {
      // Strip any remaining quotes from individual segments
      const clean = part.replace(/"/g, '')
      if (!clean) continue
      if (!current[clean]) current[clean] = {}
      current = current[clean]
    }
  }
  return tree
}

// ─── Recursive tree visualizer ──────────────────────────────────

const TreeVisualizer: React.FC<{ tree: TreeNode }> = ({ tree }) => {
  const roots = Object.keys(tree)
  if (roots.length === 0) return null
  return (
    <List dense disablePadding>
      {roots.map((root) => (
        <TreeBranch key={root} name={root} node={tree[root]} depth={0} />
      ))}
    </List>
  )
}

// ─── Placeholder ────────────────────────────────────────────────

const PLACEHOLDER = `C:\\Users\\john\\Documents\\report.docx
C:\\Users\\john\\Documents\\notes.txt
C:\\Users\\john\\Pictures\\vacation\\photo1.jpg
C:\\Users\\john\\Pictures\\vacation\\photo2.jpg
C:\\Users\\john\\Desktop\\project\\src\\index.ts
C:\\Users\\john\\Desktop\\project\\package.json`

// ─── Main component ─────────────────────────────────────────────

const FilePathTree: React.FC = () => {
  const [input, setInput] = useState('')
  const [tree, setTree] = useState<TreeNode | null>(null)
  const [jsonOutput, setJsonOutput] = useState('')
  const [lineCount, setLineCount] = useState(0)
  const [viewTab, setViewTab] = useState(0)
  const { showSnackbar } = useSnackbar()

  // Youth + save state
  const [youthList, setYouthList] = useState<Youth[]>([])
  const [selectedYouth, setSelectedYouth] = useState<Youth | null>(null)
  const [saveLabel, setSaveLabel] = useState('')
  const [saving, setSaving] = useState(false)

  // Saved snapshots dialog
  const [historyOpen, setHistoryOpen] = useState(false)
  const [snapshots, setSnapshots] = useState<FolderSnapshotSummary[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  useEffect(() => {
    apiClient.listYouth().then((res) => {
      const active = (res.data as Youth[]).filter((y) => y.status === 0)
      active.sort((a, b) => `${a.last_name} ${a.first_name}`.localeCompare(`${b.last_name} ${b.first_name}`))
      setYouthList(active)
    }).catch(() => {})
  }, [])

  const handleParse = useCallback(() => {
    const lines = input.split('\n').filter((l) => l.trim())
    if (lines.length === 0) return
    setLineCount(lines.length)
    const built = buildTree(lines)
    setTree(built)
    setJsonOutput(JSON.stringify(built, null, 2))
  }, [input])

  const handleCopy = useCallback(async () => {
    if (!jsonOutput) return
    try {
      await navigator.clipboard.writeText(jsonOutput)
    } catch {
      const area = document.createElement('textarea')
      area.value = jsonOutput
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      document.body.removeChild(area)
    }
    showSnackbar('JSON copied to clipboard')
  }, [jsonOutput])

  const handleClear = useCallback(() => {
    setInput('')
    setTree(null)
    setJsonOutput('')
    setLineCount(0)
  }, [])

  const handleSave = useCallback(async () => {
    if (!selectedYouth || !jsonOutput) return
    setSaving(true)
    try {
      await apiClient.post('/folder-snapshots/', {
        youth_id: selectedYouth.id,
        label: saveLabel || null,
        raw_paths: input,
        tree_json: jsonOutput,
      })
      showSnackbar(`Saved to ${selectedYouth.first_name} ${selectedYouth.last_name}'s folder`)
      setSaveLabel('')
    } catch {
      showSnackbar('Failed to save — try again', 'error')
    } finally {
      setSaving(false)
    }
  }, [selectedYouth, jsonOutput, saveLabel, input])

  const openHistory = useCallback(async () => {
    if (!selectedYouth) {
      showSnackbar('Select a youth first to view their saved folders', 'info')
      return
    }
    setHistoryOpen(true)
    setLoadingHistory(true)
    try {
      const res = await apiClient.get<FolderSnapshotSummary[]>(`/folder-snapshots/youth/${selectedYouth.id}`)
      setSnapshots(res.data)
    } catch {
      setSnapshots([])
    } finally {
      setLoadingHistory(false)
    }
  }, [selectedYouth])

  const loadSnapshot = useCallback(async (id: number) => {
    try {
      const res = await apiClient.get<FolderSnapshotFull>(`/folder-snapshots/${id}`)
      const s = res.data
      setInput(s.raw_paths)
      const parsed = JSON.parse(s.tree_json) as TreeNode
      setTree(parsed)
      setJsonOutput(JSON.stringify(parsed, null, 2))
      setLineCount(s.raw_paths.split('\n').filter((l) => l.trim()).length)
      setHistoryOpen(false)
      showSnackbar('Snapshot loaded')
    } catch {
      showSnackbar('Failed to load snapshot', 'error')
    }
  }, [])

  const deleteSnapshot = useCallback(async (id: number) => {
    try {
      await apiClient.delete(`/folder-snapshots/${id}`)
      setSnapshots((prev) => prev.filter((s) => s.id !== id))
      showSnackbar('Snapshot deleted')
    } catch {
      showSnackbar('Failed to delete', 'error')
    }
  }, [])

  return (
    <Box sx={{ p: 3, maxWidth: 1400, mx: 'auto' }}>
      <Typography variant="h4" fontWeight="bold" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <TreeIcon fontSize="large" />
        File Path Tree Builder
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
        Paste file paths (one per line), build a tree, and optionally save as a youth's folder snapshot.
      </Typography>

      {/* Save controls row */}
      <Paper elevation={1} sx={{ p: 2, mb: 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
          <Autocomplete
            options={youthList}
            getOptionLabel={(y) => `${y.last_name}, ${y.first_name}`}
            value={selectedYouth}
            onChange={(_, v) => setSelectedYouth(v)}
            sx={{ minWidth: 260 }}
            renderInput={(params) => <TextField {...params} label="Select Youth" size="small" />}
          />
          <TextField
            label="Label (optional)"
            size="small"
            value={saveLabel}
            onChange={(e) => setSaveLabel(e.target.value)}
            sx={{ minWidth: 200 }}
            placeholder="e.g. Initial intake folder"
          />
          <Button
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={handleSave}
            disabled={!selectedYouth || !jsonOutput || saving}
          >
            {saving ? 'Saving…' : 'Save to Youth'}
          </Button>
          <Button
            variant="outlined"
            startIcon={<HistoryIcon />}
            onClick={openHistory}
            disabled={!selectedYouth}
          >
            Saved Folders
          </Button>
        </Stack>
      </Paper>

      <Stack direction={{ xs: 'column', lg: 'row' }} spacing={3}>
        {/* Input Panel */}
        <Paper elevation={2} sx={{ flex: 1, p: 3 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Typography variant="h6" fontWeight="bold">Input Paths</Typography>
            <Stack direction="row" spacing={1}>
              <Button variant="contained" startIcon={<ParseIcon />} onClick={handleParse} disabled={!input.trim()}>
                Build Tree
              </Button>
              <Tooltip title="Clear all">
                <IconButton onClick={handleClear} size="small" aria-label="Clear all"><ClearIcon /></IconButton>
              </Tooltip>
            </Stack>
          </Stack>
          <TextField
            multiline
            fullWidth
            minRows={20}
            maxRows={30}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={PLACEHOLDER}
            sx={{
              '& .MuiInputBase-input': {
                fontFamily: '"Fira Code", "Cascadia Code", "Consolas", monospace',
                fontSize: '0.85rem',
                lineHeight: 1.6,
              },
            }}
          />
        </Paper>

        {/* Output Panel */}
        <Paper elevation={2} sx={{ flex: 1, p: 3 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
            <Typography variant="h6" fontWeight="bold">
              Output
              {lineCount > 0 && (
                <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                  ({lineCount} path{lineCount !== 1 ? 's' : ''})
                </Typography>
              )}
            </Typography>
            {jsonOutput && (
              <Tooltip title="Copy JSON">
                <IconButton onClick={handleCopy} color="primary" aria-label="Copy JSON"><CopyIcon /></IconButton>
              </Tooltip>
            )}
          </Stack>

          {tree ? (
            <>
              <Tabs value={viewTab} onChange={(_, v) => setViewTab(v)} sx={{ mb: 1 }}>
                <Tab label="Tree View" />
                <Tab label="JSON" />
              </Tabs>

              {viewTab === 0 ? (
                <Box
                  sx={{
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 1,
                    maxHeight: 500,
                    overflow: 'auto',
                    bgcolor: 'background.default',
                  }}
                >
                  <TreeVisualizer tree={tree} />
                </Box>
              ) : (
                <Box
                  component="pre"
                  sx={{
                    bgcolor: 'grey.900',
                    color: '#4fc3f7',
                    p: 2,
                    borderRadius: 1,
                    overflow: 'auto',
                    maxHeight: 500,
                    minHeight: 300,
                    fontFamily: '"Fira Code", "Cascadia Code", "Consolas", monospace',
                    fontSize: '0.85rem',
                    lineHeight: 1.6,
                    m: 0,
                    whiteSpace: 'pre',
                  }}
                >
                  {jsonOutput}
                </Box>
              )}
            </>
          ) : (
            <Alert severity="info" sx={{ mt: 1 }}>
              Paste file paths on the left and click <strong>Build Tree</strong> to visualize.
            </Alert>
          )}
        </Paper>
      </Stack>

      {/* Saved Snapshots Dialog */}
      <Dialog open={historyOpen} onClose={() => setHistoryOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Saved Folders — {selectedYouth?.first_name} {selectedYouth?.last_name}
        </DialogTitle>
        <DialogContent dividers>
          {loadingHistory ? (
            <Typography color="text.secondary">Loading…</Typography>
          ) : snapshots.length === 0 ? (
            <Alert severity="info">No saved folder snapshots for this youth.</Alert>
          ) : (
            <List disablePadding>
              {snapshots.map((s, i) => (
                <React.Fragment key={s.id}>
                  {i > 0 && <Divider />}
                  <ListItem disablePadding secondaryAction={
                    <Stack direction="row" spacing={0.5}>
                      <Tooltip title="Load"><IconButton size="small" onClick={() => loadSnapshot(s.id)} aria-label="Load snapshot"><ViewIcon fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title="Delete"><IconButton size="small" color="error" onClick={() => deleteSnapshot(s.id)} aria-label="Delete snapshot"><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                    </Stack>
                  }>
                    <ListItemButton onClick={() => loadSnapshot(s.id)}>
                      <ListItemIcon><FolderIcon color="primary" /></ListItemIcon>
                      <ListItemText
                        primary={s.label || `Snapshot #${s.id}`}
                        secondary={`${new Date(s.date_created).toLocaleString()} · ${s.path_count} paths`}
                      />
                    </ListItemButton>
                  </ListItem>
                </React.Fragment>
              ))}
            </List>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHistoryOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default FilePathTree
