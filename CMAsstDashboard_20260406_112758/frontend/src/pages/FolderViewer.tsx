import React, { useState, useCallback, useEffect } from 'react'
import {
  Box,
  Paper,
  Typography,
  Autocomplete,
  TextField,
  Stack,
  Alert,
  List,
  Divider,
  CircularProgress,
  Card,
  CardActionArea,
  CardContent,
} from '@mui/material'
import {
  FolderOpen as FolderOpenIcon,
  Folder as FolderIcon,
  AccessTime as TimeIcon,
  Description as PathsIcon,
} from '@mui/icons-material'
import { apiClient } from '../services/api'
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

// ─── Main page ──────────────────────────────────────────────────

const FolderViewer: React.FC = () => {
  const [youthList, setYouthList] = useState<Youth[]>([])
  const [selectedYouth, setSelectedYouth] = useState<Youth | null>(null)

  const [snapshots, setSnapshots] = useState<FolderSnapshotSummary[]>([])
  const [loadingList, setLoadingList] = useState(false)

  const [activeSnapshot, setActiveSnapshot] = useState<FolderSnapshotFull | null>(null)
  const [tree, setTree] = useState<TreeNode | null>(null)
  const [loadingTree, setLoadingTree] = useState(false)

  // Load youth on mount
  useEffect(() => {
    apiClient.listYouth().then((res) => {
      const active = (res.data as Youth[]).filter((y: Youth) => y.status === 0)
      active.sort((a: Youth, b: Youth) =>
        `${a.last_name} ${a.first_name}`.localeCompare(`${b.last_name} ${b.first_name}`),
      )
      setYouthList(active)
    }).catch(() => {})
  }, [])

  // Load snapshots when youth changes
  const handleYouthChange = useCallback(async (_: unknown, youth: Youth | null) => {
    setSelectedYouth(youth)
    setActiveSnapshot(null)
    setTree(null)
    setSnapshots([])

    if (!youth) return
    setLoadingList(true)
    try {
      const res = await apiClient.get<FolderSnapshotSummary[]>(`/folder-snapshots/youth/${youth.id}`)
      setSnapshots(res.data)
    } catch {
      setSnapshots([])
    } finally {
      setLoadingList(false)
    }
  }, [])

  // Load a specific snapshot
  const handleLoadSnapshot = useCallback(async (id: number) => {
    setLoadingTree(true)
    try {
      const res = await apiClient.get<FolderSnapshotFull>(`/folder-snapshots/${id}`)
      const snap = res.data
      setActiveSnapshot(snap)
      setTree(JSON.parse(snap.tree_json) as TreeNode)
    } catch {
      setActiveSnapshot(null)
      setTree(null)
    } finally {
      setLoadingTree(false)
    }
  }, [])

  return (
    <Box sx={{ p: 3, maxWidth: 1400, mx: 'auto' }}>
      {/* Header */}
      <Typography variant="h4" fontWeight="bold" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <FolderOpenIcon fontSize="large" />
        Folder Viewer
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Select a youth and load one of their saved folder snapshots to browse the file tree.
      </Typography>

      {/* Youth selector */}
      <Paper elevation={1} sx={{ p: 2, mb: 3 }}>
        <Autocomplete
          options={youthList}
          getOptionLabel={(y) => `${y.last_name}, ${y.first_name}`}
          value={selectedYouth}
          onChange={handleYouthChange}
          sx={{ maxWidth: 400 }}
          renderInput={(params) => <TextField {...params} label="Select Youth" size="small" />}
        />
      </Paper>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
        {/* Snapshot list panel */}
        <Paper elevation={2} sx={{ width: { xs: '100%', md: 340 }, flexShrink: 0, p: 2 }}>
          <Typography variant="h6" fontWeight="bold" sx={{ mb: 1 }}>
            Saved Folders
          </Typography>
          <Divider sx={{ mb: 1 }} />

          {!selectedYouth ? (
            <Alert severity="info" variant="outlined" sx={{ mt: 1 }}>
              Select a youth to see their folders.
            </Alert>
          ) : loadingList ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress size={28} />
            </Box>
          ) : snapshots.length === 0 ? (
            <Alert severity="info" variant="outlined" sx={{ mt: 1 }}>
              No saved folders for this youth.
            </Alert>
          ) : (
            <Stack spacing={1}>
              {snapshots.map((s) => (
                <Card
                  key={s.id}
                  variant="outlined"
                  sx={{
                    borderColor: activeSnapshot?.id === s.id ? 'primary.main' : 'divider',
                    borderWidth: activeSnapshot?.id === s.id ? 2 : 1,
                    bgcolor: activeSnapshot?.id === s.id ? 'action.selected' : 'background.paper',
                  }}
                >
                  <CardActionArea onClick={() => handleLoadSnapshot(s.id)}>
                    <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                      <Typography variant="subtitle2" fontWeight="bold" noWrap>
                        <FolderIcon fontSize="small" sx={{ verticalAlign: 'middle', mr: 0.5, color: 'primary.main' }} />
                        {s.label || `Snapshot #${s.id}`}
                      </Typography>
                      <Stack direction="row" spacing={2} sx={{ mt: 0.5 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <TimeIcon sx={{ fontSize: 14 }} />
                          {new Date(s.date_created).toLocaleDateString()}{' '}
                          {new Date(s.date_created).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <PathsIcon sx={{ fontSize: 14 }} />
                          {s.path_count} paths
                        </Typography>
                      </Stack>
                    </CardContent>
                  </CardActionArea>
                </Card>
              ))}
            </Stack>
          )}
        </Paper>

        {/* Tree view panel */}
        <Paper elevation={2} sx={{ flex: 1, p: 2, minHeight: 400 }}>
          <Typography variant="h6" fontWeight="bold" sx={{ mb: 1 }}>
            File Tree
            {activeSnapshot && (
              <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                — {activeSnapshot.label || `Snapshot #${activeSnapshot.id}`}
              </Typography>
            )}
          </Typography>
          <Divider sx={{ mb: 1 }} />

          {loadingTree ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : tree ? (
            <Box
              sx={{
                border: 1,
                borderColor: 'divider',
                borderRadius: 1,
                maxHeight: 600,
                overflow: 'auto',
                bgcolor: 'background.default',
              }}
            >
              <List dense disablePadding>
                {Object.keys(tree).map((root) => (
                  <TreeBranch key={root} name={root} node={tree[root]} depth={0} />
                ))}
              </List>
            </Box>
          ) : (
            <Alert severity="info" variant="outlined" sx={{ mt: 1 }}>
              {selectedYouth
                ? 'Select a folder from the list to view its file tree.'
                : 'Select a youth and a folder to view.'}
            </Alert>
          )}
        </Paper>
      </Stack>
    </Box>
  )
}

export default FolderViewer
