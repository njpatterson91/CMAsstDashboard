import React, { useState } from 'react'
import {
  Box, Typography, Card, CardContent, Tabs, Tab, Button, IconButton,
  TextField, Select, MenuItem, FormControl, InputLabel, Chip, Dialog,
  DialogTitle, DialogContent, DialogActions, Alert, List, ListItem,
  ListItemText, ListItemSecondaryAction, Divider, Paper, Stack,
  CircularProgress, Tooltip,
} from '@mui/material'
import {
  Add as AddIcon, Delete as DeleteIcon, Edit as EditIcon,
  PlayArrow as RunIcon, CheckCircle as PassIcon, Cancel as FailIcon,
  Save as SaveIcon, ContentCopy as CopyIcon,
  ExpandMore as ExpandMoreIcon, FolderOpen as FolderIcon,
  InsertDriveFile as FileIcon, ChevronRight as ChevronRightIcon,
  MyLocation as PickIcon, Clear as ClearIcon,
} from '@mui/icons-material'
import { apiClient } from '../services/api'
import { getErrorMessage } from '../utils/errorHandler'
import { useConfirmDialog } from '../hooks/useConfirmDialog'
import { useQueryClient } from '@tanstack/react-query'
import { useAuditConfigs } from '../hooks/queries/useAuditConfigs'
import { useYouth } from '../hooks/queries/useYouth'
import { useYouthSnapshots, useSnapshotDetail } from '../hooks/queries/useFolderSnapshots'

/* ──────────────── Types ──────────────── */

interface AuditRule {
  id: string
  rule_type: 'required_file' | 'required_folder' | 'min_count' | 'no_empty_folder' | 'file_extension'
  path_scope: string
  pattern: string
  descriptor?: string
  min_count?: number
  label: string
  file_ext?: string
  check_subfolders?: boolean
}

interface AuditConfig {
  id: number
  name: string
  description: string
  rules: AuditRule[]
  date_created: string
  date_modified: string
}

interface AuditConfigSummary {
  id: number
  name: string
  description: string
  rule_count: number
  date_modified: string
}

interface AuditResultItem {
  rule_id: string
  label: string
  rule_type: string
  passed: boolean
  expected: string
  found_count: number
  matched_files: string[]
}

interface AuditRunResponse {
  youth_name: string
  config_name: string
  snapshot_label: string
  total_rules: number
  passed: number
  failed: number
  results: AuditResultItem[]
}

interface SnapshotSummary {
  id: number
  label: string
  date_created: string
}

interface Youth {
  id: number
  first_name: string
  last_name: string
}

interface SnapshotDetail {
  id: number
  youth_id: number
  label: string
  tree_json: string
  date_created: string
}

/* ──────────── Placeholder chips ──────────── */
const PLACEHOLDERS = ['{first_initial}', '{first_name}', '{last_name}', '{descriptor}', '{date}', '{any}']

/* ──────────── Recursive tree renderer ──────────── */
const TreeNode: React.FC<{
  name: string; node: Record<string, unknown>; depth?: number; path?: string;
  onFolderClick?: (path: string) => void; activePath?: string;
}> = ({ name, node, depth = 0, path = '', onFolderClick, activePath }) => {
  const [open, setOpen] = useState(false)
  const isFolder = typeof node === 'object' && node !== null && Object.keys(node).length > 0
  const children = isFolder ? Object.entries(node) : []
  const fullPath = path ? `${path}/${name}` : name
  const isActive = activePath === fullPath
  const isPickMode = !!onFolderClick

  return (
    <Box sx={{ ml: depth * 2 }}>
      <Box
        sx={{
          display: 'flex', alignItems: 'center',
          cursor: isFolder ? 'pointer' : 'default',
          py: 0.15, px: 0.5, borderRadius: 0.5,
          bgcolor: isActive ? 'primary.50' : 'transparent',
          border: isActive ? '1px solid' : '1px solid transparent',
          borderColor: isActive ? 'primary.main' : 'transparent',
          '&:hover': { bgcolor: isFolder && isPickMode ? 'primary.50' : 'action.hover' },
        }}
        onClick={() => {
          if (isFolder) {
            if (isPickMode && onFolderClick) {
              onFolderClick(fullPath)
            }
            setOpen(!open)
          }
        }}
      >
        {isFolder ? (open ? <ExpandMoreIcon sx={{ fontSize: 16, color: 'text.secondary' }} /> : <ChevronRightIcon sx={{ fontSize: 16, color: 'text.secondary' }} />) : <Box sx={{ width: 16 }} />}
        {isFolder ? <FolderIcon sx={{ fontSize: 16, color: isActive ? 'primary.main' : 'warning.main', mr: 0.5 }} /> : <FileIcon sx={{ fontSize: 16, color: 'action.active', mr: 0.5 }} />}
        <Typography variant="caption" sx={{ fontSize: '0.8rem', fontWeight: isActive ? 600 : 400, color: isActive ? 'primary.main' : 'text.primary' }}>{name}</Typography>
        {isFolder && isPickMode && (
          <PickIcon sx={{ fontSize: 12, color: 'primary.main', ml: 0.5, opacity: 0.5 }} />
        )}
      </Box>
      {open && children.map(([key, val]) => (
        <TreeNode key={key} name={key} node={val as Record<string, unknown>} depth={depth + 1} path={fullPath}
          onFolderClick={onFolderClick} activePath={activePath} />
      ))}
    </Box>
  )
}

const newRule = (): AuditRule => ({
  id: crypto.randomUUID(),
  rule_type: 'required_file',
  path_scope: '',
  pattern: '',
  label: '',
  file_ext: '',
  check_subfolders: false,
})

/* ====================================================================== */
/*                              AuditTool                                 */
/* ====================================================================== */

const AuditTool: React.FC = () => {
  const { confirm, ConfirmDialogComponent } = useConfirmDialog()
  const queryClient = useQueryClient()
  const [tab, setTab] = useState(0)

  /* ── Config list from React Query ── */
  const { data: configs = [], isLoading: loadingConfigs } = useAuditConfigs()

  /* ── Editor state ── */
  const [editOpen, setEditOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [editRules, setEditRules] = useState<AuditRule[]>([newRule()])
  const [saving, setSaving] = useState(false)
  const [editError, setEditError] = useState('')

  /* ── Editor preview state (youth/snapshot tree) ── */
  const [previewYouth, setPreviewYouth] = useState<number | ''>('')
  const { data: previewSnapshots = [] } = useYouthSnapshots(previewYouth)
  const [previewSnapshotId, setPreviewSnapshotId] = useState<number | ''>('')
  const { data: previewSnapshotDetail } = useSnapshotDetail(previewSnapshotId)
  const previewTree = previewSnapshotDetail?.parsedTree ?? null
  const [previewOpen, setPreviewOpen] = useState(false)
  const [pickingScopeForRule, setPickingScopeForRule] = useState<number | null>(null) // rule index

  /* ── Run state ── */
  const { data: youthList = [] } = useYouth()
  const [selectedYouth, setSelectedYouth] = useState<number | ''>('')
  const { data: snapshots = [] } = useYouthSnapshots(selectedYouth)
  const [selectedSnapshot, setSelectedSnapshot] = useState<number | ''>('')
  const [selectedConfig, setSelectedConfig] = useState<number | ''>('')
  const [running, setRunning] = useState(false)
  const [runResult, setRunResult] = useState<AuditRunResponse | null>(null)
  const [runError, setRunError] = useState('')

  // Reset dependent selections when parent changes
  const handlePreviewYouthChange = (id: number | '') => {
    setPreviewYouth(id)
    setPreviewSnapshotId('')
  }
  const handleSelectedYouthChange = (id: number | '') => {
    setSelectedYouth(id)
    setSelectedSnapshot('')
  }

  /* ── Config CRUD ── */
  const openNew = () => {
    setEditId(null); setEditName(''); setEditDesc(''); setEditRules([newRule()]); setEditError('')
    setPreviewYouth(''); setPreviewSnapshotId(''); setPreviewOpen(false); setPickingScopeForRule(null)
    setEditOpen(true)
  }
  const openEdit = async (id: number) => {
    try {
      const res = await apiClient.get<AuditConfig>(`/audit-configs/${id}`)
      const c = res.data
      setEditId(c.id); setEditName(c.name); setEditDesc(c.description); setEditRules(c.rules.length ? c.rules : [newRule()]); setEditError('')
      setPreviewYouth(''); setPreviewSnapshotId(''); setPreviewOpen(false); setPickingScopeForRule(null)
      setEditOpen(true)
    } catch { /* ignore */ }
  }
  const handleSave = async () => {
    if (!editName.trim()) { setEditError('Name is required'); return }
    if (editRules.some(r => !r.label.trim())) { setEditError('All rules need a label'); return }
    const needsPattern = (r: AuditRule) => !['required_folder', 'no_empty_folder', 'file_extension'].includes(r.rule_type)
    if (editRules.some(r => needsPattern(r) && !r.pattern.trim())) { setEditError('File/count rules need a pattern'); return }
    if (editRules.some(r => r.rule_type === 'file_extension' && !r.file_ext?.trim())) { setEditError('File extension rules need an extension (e.g. pdf)'); return }
    setSaving(true); setEditError('')
    try {
      const body = { name: editName.trim(), description: editDesc.trim(), rules: editRules }
      if (editId) {
        await apiClient.put(`/audit-configs/${editId}`, body)
      } else {
        await apiClient.post('/audit-configs/', body)
      }
      setEditOpen(false); queryClient.invalidateQueries({ queryKey: ['audit-configs'] })
    } catch (e: unknown) {
      setEditError(getErrorMessage(e, 'Save failed'))
    }
    setSaving(false)
  }
  const handleDelete = async (id: number) => {
    const ok = await confirm({ title: 'Delete Config', message: 'Delete this audit config?' })
    if (!ok) return
    try { await apiClient.delete(`/audit-configs/${id}`); queryClient.invalidateQueries({ queryKey: ['audit-configs'] }) } catch { /* ignore */ }
  }

  const duplicateConfig = async (id: number) => {
    try {
      const res = await apiClient.get<AuditConfig>(`/audit-configs/${id}`)
      const c = res.data
      setEditId(null)
      setEditName(`${c.name} (Copy)`)
      setEditDesc(c.description)
      setEditRules(c.rules.map(r => ({ ...r, id: crypto.randomUUID() })))
      setEditError('')
      setEditOpen(true)
    } catch { /* ignore */ }
  }

  /* ── Rule editing helpers ── */
  const updateRule = (idx: number, patch: Partial<AuditRule>) => {
    setEditRules(prev => prev.map((r, i) => i === idx ? { ...r, ...patch } : r))
  }
  const removeRule = (idx: number) => setEditRules(prev => prev.filter((_, i) => i !== idx))
  const addRule = () => setEditRules(prev => [...prev, newRule()])

  const insertPlaceholder = (ruleIdx: number, ph: string) => {
    setEditRules(prev => prev.map((r, i) => i === ruleIdx ? { ...r, pattern: r.pattern + ph } : r))
  }

  /* ── Folder scope picking ── */
  const handleFolderPick = (folderPath: string) => {
    if (pickingScopeForRule !== null) {
      updateRule(pickingScopeForRule, { path_scope: folderPath })
      setPickingScopeForRule(null)
    }
  }

  /* ── Run audit ── */
  const handleRun = async () => {
    if (!selectedConfig || !selectedSnapshot) return
    setRunning(true); setRunError(''); setRunResult(null)
    try {
      const res = await apiClient.post<AuditRunResponse>('/audit-configs/run', {
        config_id: selectedConfig,
        snapshot_id: selectedSnapshot,
      })
      setRunResult(res.data)
    } catch (e: unknown) {
      setRunError(getErrorMessage(e, 'Audit failed'))
    }
    setRunning(false)
  }

  /* ====================================================================== */
  /*                               Render                                   */
  /* ====================================================================== */
  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>Audit Tool</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Create rule-based configs and run them against saved folder snapshots.
      </Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Config Builder" />
        <Tab label="Run Audit" />
      </Tabs>

      {/* ═════════════════ TAB 0 — Config Builder ═════════════════ */}
      {tab === 0 && (
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="h6">Saved Configs</Typography>
            <Button variant="contained" startIcon={<AddIcon />} onClick={openNew}>New Config</Button>
          </Box>

          {loadingConfigs ? <CircularProgress size={24} /> : configs.length === 0 ? (
            <Alert severity="info">No configs yet. Click "New Config" to create one.</Alert>
          ) : (
            <List sx={{ bgcolor: 'background.paper', borderRadius: 1 }}>
              {configs.map((c, i) => (
                <React.Fragment key={c.id}>
                  {i > 0 && <Divider />}
                  <ListItem>
                    <ListItemText
                      primary={c.name}
                      secondary={`${c.rule_count} rule${c.rule_count !== 1 ? 's' : ''} — ${c.description || 'No description'}`}
                    />
                    <ListItemSecondaryAction>
                      <Tooltip title="Duplicate"><IconButton onClick={() => duplicateConfig(c.id)} aria-label="Duplicate config"><CopyIcon fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title="Edit"><IconButton onClick={() => openEdit(c.id)} aria-label="Edit config"><EditIcon fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title="Delete"><IconButton onClick={() => handleDelete(c.id)} aria-label="Delete config"><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                    </ListItemSecondaryAction>
                  </ListItem>
                </React.Fragment>
              ))}
            </List>
          )}

          {/* ─── Editor Dialog ─── */}
          <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="md" fullWidth>
            <DialogTitle>{editId ? 'Edit Config' : 'New Config'}</DialogTitle>
            <DialogContent dividers>
              {editError && <Alert severity="error" sx={{ mb: 2 }}>{editError}</Alert>}
              <Stack spacing={2} sx={{ mt: 1 }}>
                <TextField label="Config Name" fullWidth value={editName} onChange={e => setEditName(e.target.value)} />
                <TextField label="Description" fullWidth value={editDesc} onChange={e => setEditDesc(e.target.value)} />

                {/* ─── Folder Structure Preview ─── */}
                <Paper variant="outlined" sx={{ p: 2, bgcolor: 'grey.50' }}>
                  <Box
                    sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer', mb: previewOpen ? 1.5 : 0 }}
                    onClick={() => setPreviewOpen(!previewOpen)}
                  >
                    {previewOpen ? <ExpandMoreIcon fontSize="small" /> : <ChevronRightIcon fontSize="small" />}
                    <FolderIcon sx={{ fontSize: 18, color: 'warning.main', mx: 0.5 }} />
                    <Typography variant="subtitle2">Preview Folder Structure</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>(reference while building rules)</Typography>
                  </Box>
                  {previewOpen && (
                    <Stack spacing={1.5}>
                      {pickingScopeForRule !== null && (
                        <Alert severity="info" sx={{ py: 0.5 }}>
                          Click a folder below to set the path scope for <strong>Rule #{pickingScopeForRule + 1}</strong>
                          <Button size="small" sx={{ ml: 1 }} onClick={() => setPickingScopeForRule(null)}>Cancel</Button>
                        </Alert>
                      )}
                      <Box sx={{ display: 'flex', gap: 2 }}>
                        <FormControl size="small" sx={{ flex: 1 }}>
                          <InputLabel>Youth</InputLabel>
                          <Select label="Youth" value={previewYouth} onChange={e => handlePreviewYouthChange(e.target.value as number)}>
                            {youthList.map(y => <MenuItem key={y.id} value={y.id}>{y.first_name[0]}{y.last_name} — {y.first_name} {y.last_name}</MenuItem>)}
                          </Select>
                        </FormControl>
                        <FormControl size="small" sx={{ flex: 1 }} disabled={!previewYouth}>
                          <InputLabel>Snapshot</InputLabel>
                          <Select label="Snapshot" value={previewSnapshotId} onChange={e => setPreviewSnapshotId(e.target.value as number)}>
                            {previewSnapshots.map(s => <MenuItem key={s.id} value={s.id}>{s.label || `Snapshot #${s.id}`} — {new Date(s.date_created).toLocaleDateString()}</MenuItem>)}
                          </Select>
                        </FormControl>
                      </Box>
                      {previewTree && (
                        <Paper variant="outlined" sx={{ p: 1.5, maxHeight: 300, overflow: 'auto', bgcolor: 'background.paper' }}>
                          {Object.entries(previewTree).map(([key, val]) => (
                            <TreeNode key={key} name={key} node={val as Record<string, unknown>}
                              onFolderClick={pickingScopeForRule !== null ? handleFolderPick : undefined}
                              activePath={pickingScopeForRule !== null ? editRules[pickingScopeForRule]?.path_scope : undefined}
                            />
                          ))}
                        </Paper>
                      )}
                      {previewYouth && previewSnapshots.length === 0 && (
                        <Typography variant="caption" color="text.secondary">No snapshots saved for this youth.</Typography>
                      )}
                    </Stack>
                  )}
                </Paper>

                <Divider />
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>Rules</Typography>

                {editRules.map((rule, idx) => (
                  <Paper key={rule.id} variant="outlined" sx={{ p: 2 }}>
                    <Stack spacing={1.5}>
                      <Box sx={{ display: 'flex', gap: 2 }}>
                        <FormControl size="small" sx={{ minWidth: 160 }}>
                          <InputLabel>Type</InputLabel>
                          <Select label="Type" value={rule.rule_type} onChange={e => updateRule(idx, { rule_type: e.target.value as AuditRule['rule_type'] })}>
                            <MenuItem value="required_file">Required File</MenuItem>
                            <MenuItem value="required_folder">Required Folder</MenuItem>
                            <MenuItem value="min_count">Min Count</MenuItem>
                            <MenuItem value="no_empty_folder">No Empty Folder</MenuItem>
                            <MenuItem value="file_extension">File Extension Count</MenuItem>
                          </Select>
                        </FormControl>
                        <TextField label="Label" size="small" fullWidth value={rule.label} onChange={e => updateRule(idx, { label: e.target.value })} placeholder="e.g. Intake form present" />
                        <IconButton color="error" onClick={() => removeRule(idx)} disabled={editRules.length === 1} aria-label="Remove rule"><DeleteIcon /></IconButton>
                      </Box>

                      <TextField label="Path Scope (subfolder)" size="small" fullWidth value={rule.path_scope}
                        onChange={e => updateRule(idx, { path_scope: e.target.value })}
                        placeholder="Click 'Pick' to select from tree, or type manually"
                        InputProps={{
                          endAdornment: (
                            <Box sx={{ display: 'flex', gap: 0.5 }}>
                              {rule.path_scope && (
                                <Tooltip title="Clear scope">
                                  <IconButton size="small" onClick={() => updateRule(idx, { path_scope: '' })} aria-label="Clear scope"><ClearIcon fontSize="small" /></IconButton>
                                </Tooltip>
                              )}
                              <Tooltip title={previewTree ? 'Pick folder from tree' : 'Load a snapshot above first'}>
                                <span>
                                  <Button
                                    size="small" variant={pickingScopeForRule === idx ? 'contained' : 'outlined'}
                                    startIcon={<PickIcon sx={{ fontSize: 14 }} />}
                                    disabled={!previewTree}
                                    onClick={() => {
                                      setPreviewOpen(true)
                                      setPickingScopeForRule(pickingScopeForRule === idx ? null : idx)
                                    }}
                                    sx={{ minWidth: 'auto', whiteSpace: 'nowrap', fontSize: '0.75rem' }}
                                  >
                                    {pickingScopeForRule === idx ? 'Picking…' : 'Pick'}
                                  </Button>
                                </span>
                              </Tooltip>
                            </Box>
                          ),
                        }}
                      />
                      {rule.rule_type === 'required_folder' ? (
                        <TextField label="Folder Name (optional)" size="small" fullWidth value={rule.pattern}
                          onChange={e => updateRule(idx, { pattern: e.target.value })}
                          placeholder="Leave blank to just check path scope exists"
                          helperText="If blank, checks that the path scope folder exists. If set, searches for this subfolder name within the scope."
                        />
                      ) : rule.rule_type === 'no_empty_folder' ? (
                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            Checks that the scoped folder is not empty.{rule.check_subfolders ? ' Also checks immediate subfolders.' : ''}
                          </Typography>
                          <Box sx={{ mt: 1 }}>
                            <Chip
                              label={rule.check_subfolders ? 'Check Subfolders: ON' : 'Check Subfolders: OFF'}
                              size="small"
                              color={rule.check_subfolders ? 'primary' : 'default'}
                              variant={rule.check_subfolders ? 'filled' : 'outlined'}
                              onClick={() => updateRule(idx, { check_subfolders: !rule.check_subfolders })}
                              clickable
                            />
                          </Box>
                        </Box>
                      ) : rule.rule_type === 'file_extension' ? (
                        <Box sx={{ display: 'flex', gap: 2 }}>
                          <TextField label="Extension" size="small" value={rule.file_ext || ''}
                            onChange={e => updateRule(idx, { file_ext: e.target.value.replace(/^\./,'') })}
                            placeholder="e.g. pdf, docx" sx={{ maxWidth: 160 }}
                            helperText="File extension to count"
                          />
                          <TextField label="Min Count" size="small" type="number" value={rule.min_count ?? 1}
                            onChange={e => updateRule(idx, { min_count: Math.max(1, parseInt(e.target.value) || 1) })}
                            sx={{ maxWidth: 120 }}
                          />
                        </Box>
                      ) : (
                        <>
                          <TextField label="Pattern" size="small" fullWidth value={rule.pattern} onChange={e => updateRule(idx, { pattern: e.target.value })} placeholder="e.g. {first_initial}{last_name} Intake {date}.pdf" />

                          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', alignItems: 'center' }}>
                            <Typography variant="caption" color="text.secondary" sx={{ mr: 1 }}>Insert:</Typography>
                            {PLACEHOLDERS.map(ph => (
                              <Chip key={ph} label={ph} size="small" onClick={() => insertPlaceholder(idx, ph)} variant="outlined" clickable />
                            ))}
                          </Box>

                          {rule.pattern.includes('{descriptor}') && (
                            <TextField label="Descriptor Value" size="small" fullWidth value={rule.descriptor || ''} onChange={e => updateRule(idx, { descriptor: e.target.value })} placeholder="e.g. HealthForm, CourtOrder" />
                          )}

                          <TextField label="Extension Filter (optional)" size="small" value={rule.file_ext || ''}
                            onChange={e => updateRule(idx, { file_ext: e.target.value.replace(/^\./,'') })}
                            placeholder="e.g. pdf — leave blank for any"
                            sx={{ maxWidth: 240 }}
                            helperText="Only match files with this extension"
                          />
                        </>
                      )}

                      {rule.rule_type === 'min_count' && (
                        <TextField label="Minimum Count" size="small" type="number" value={rule.min_count ?? 1} onChange={e => updateRule(idx, { min_count: Math.max(1, parseInt(e.target.value) || 1) })} sx={{ maxWidth: 160 }} />
                      )}
                      {rule.rule_type === 'file_extension' && (
                        <Typography variant="caption" color="text.secondary">
                          Counts files with the specified extension in the scoped folder.
                        </Typography>
                      )}
                    </Stack>
                  </Paper>
                ))}

                <Button startIcon={<AddIcon />} onClick={addRule}>Add Rule</Button>
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button variant="contained" startIcon={<SaveIcon />} onClick={handleSave} disabled={saving}>
                {saving ? 'Saving…' : 'Save'}
              </Button>
            </DialogActions>
          </Dialog>
        </Box>
      )}

      {/* ═════════════════ TAB 1 — Run Audit ═════════════════ */}
      {tab === 1 && (
        <Box>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Stack spacing={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Youth</InputLabel>
                  <Select label="Youth" value={selectedYouth} onChange={e => { handleSelectedYouthChange(e.target.value as number); setRunResult(null) }}>
                    {youthList.map(y => <MenuItem key={y.id} value={y.id}>{y.first_name} {y.last_name}</MenuItem>)}
                  </Select>
                </FormControl>

                <FormControl fullWidth size="small" disabled={!selectedYouth}>
                  <InputLabel>Folder Snapshot</InputLabel>
                  <Select label="Folder Snapshot" value={selectedSnapshot} onChange={e => { setSelectedSnapshot(e.target.value as number); setRunResult(null) }}>
                    {snapshots.map(s => <MenuItem key={s.id} value={s.id}>{s.label || `Snapshot #${s.id}`} — {new Date(s.date_created).toLocaleDateString()}</MenuItem>)}
                  </Select>
                </FormControl>

                <FormControl fullWidth size="small">
                  <InputLabel>Audit Config</InputLabel>
                  <Select label="Audit Config" value={selectedConfig} onChange={e => { setSelectedConfig(e.target.value as number); setRunResult(null) }}>
                    {configs.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                  </Select>
                </FormControl>

                <Button
                  variant="contained"
                  startIcon={running ? <CircularProgress size={18} color="inherit" /> : <RunIcon />}
                  disabled={!selectedConfig || !selectedSnapshot || running}
                  onClick={handleRun}
                >
                  {running ? 'Running…' : 'Run Audit'}
                </Button>
              </Stack>
            </CardContent>
          </Card>

          {runError && <Alert severity="error" sx={{ mb: 2 }}>{runError}</Alert>}

          {runResult && (
            <Box>
              <Card sx={{ mb: 2, bgcolor: runResult.failed === 0 ? 'success.50' : 'warning.50' }}>
                <CardContent>
                  <Typography variant="h6">{runResult.config_name} — {runResult.youth_name}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Snapshot: {runResult.snapshot_label}</Typography>
                  <Box sx={{ display: 'flex', gap: 3 }}>
                    <Chip icon={<PassIcon />} label={`${runResult.passed} Passed`} color="success" />
                    <Chip icon={<FailIcon />} label={`${runResult.failed} Failed`} color={runResult.failed > 0 ? 'error' : 'default'} />
                    <Chip label={`${runResult.total_rules} Total`} variant="outlined" />
                  </Box>
                </CardContent>
              </Card>

              <Stack spacing={1}>
                {runResult.results.map(r => (
                  <Paper key={r.rule_id} variant="outlined" sx={{ p: 2, borderLeft: 4, borderColor: r.passed ? 'success.main' : 'error.main' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                      {r.passed ? <PassIcon color="success" fontSize="small" /> : <FailIcon color="error" fontSize="small" />}
                      <Typography variant="subtitle2">{r.label}</Typography>
                      <Chip label={r.rule_type.replace('_', ' ')} size="small" variant="outlined" sx={{ ml: 'auto' }} />
                    </Box>
                    <Typography variant="caption" color="text.secondary">Expected: {r.expected}</Typography>
                    {r.matched_files.length > 0 && (
                      <Typography variant="caption" display="block" color="text.secondary">Found: {r.matched_files.join(', ')}</Typography>
                    )}
                  </Paper>
                ))}
              </Stack>
            </Box>
          )}
        </Box>
      )}
      {ConfirmDialogComponent}
    </Box>
  )
}

export default AuditTool
