import React, { useState } from 'react'
import {
  Box, Typography, Button, TextField, Dialog, DialogContent, DialogActions,
  IconButton, Alert, CircularProgress, Grid,
} from '@mui/material'
import { useTheme, alpha } from '@mui/material/styles'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import GridOnIcon from '@mui/icons-material/GridOn'
import AccessTimeIcon from '@mui/icons-material/AccessTime'
import { useSpreadsheets } from '../hooks/queries/useSpreadsheets'
import { useCreateSpreadsheet, useDeleteSpreadsheet } from '../hooks/mutations/useSpreadsheetMutations'
import { useTabContext } from '../context/TabContext'
import { useConfirmDialog } from '../hooks/useConfirmDialog'

/* Monday.com board color palette */
const BOARD_COLORS = ['#0073ea', '#00c875', '#e2445c', '#fdab3d', '#a25ddc', '#579bfc', '#ff642e', '#cab641']

const Spreadsheets: React.FC = () => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const { data: sheets = [], isLoading, error } = useSpreadsheets()
  const createSheet = useCreateSpreadsheet()
  const deleteSheet = useDeleteSpreadsheet()
  const { openTab } = useTabContext()
  const { confirm, ConfirmDialogComponent } = useConfirmDialog()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')

  const handleCreate = async () => {
    if (!newName.trim()) return
    try {
      const sheet = await createSheet.mutateAsync({ name: newName.trim(), description: newDesc.trim() || undefined })
      setDialogOpen(false)
      setNewName('')
      setNewDesc('')
      openTab({
        id: `spreadsheet-${sheet.id}`,
        label: sheet.name,
        componentKey: 'spreadsheet-view',
        params: { id: String(sheet.id) },
      })
    } catch {
      // error handled by mutation
    }
  }

  const handleDelete = async (id: number) => {
    const ok = await confirm({ title: 'Delete Spreadsheet', message: 'Are you sure you want to delete this spreadsheet? This cannot be undone.' })
    if (!ok) return
    deleteSheet.mutate(id)
  }

  const handleOpenSheet = (id: number, name: string) => {
    openTab({
      id: `spreadsheet-${id}`,
      label: name,
      componentKey: 'spreadsheet-view',
      params: { id: String(id) },
    })
  }

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - d.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours}h ago`
    const diffDays = Math.floor(diffHours / 24)
    if (diffDays < 7) return `${diffDays}d ago`
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  }

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh', flexDirection: 'column', gap: 2 }}>
        <CircularProgress size={32} sx={{ color: '#0073ea' }} />
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>Loading boards...</Typography>
      </Box>
    )
  }

  return (
    <Box sx={{ height: '100%', bgcolor: 'background.default', overflow: 'auto' }}>
      <Box sx={{ maxWidth: 1100, mx: 'auto', px: 4, py: 3 }}>
        {/* Page header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Box>
            <Typography sx={{ fontSize: 24, fontWeight: 700, color: 'text.primary', lineHeight: 1.2 }}>
              Spreadsheets
            </Typography>
            <Typography sx={{ fontSize: 14, color: 'text.secondary', mt: 0.5 }}>
              {sheets.length} board{sheets.length !== 1 ? 's' : ''}
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setDialogOpen(true)}
            sx={{
              bgcolor: '#0073ea',
              textTransform: 'none',
              fontWeight: 600,
              fontSize: 14,
              borderRadius: '8px',
              px: 2.5,
              py: 1,
              boxShadow: 'none',
              '&:hover': { bgcolor: '#0060c2', boxShadow: '0 4px 12px rgba(0,115,234,0.3)' },
            }}
          >
            New Board
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
            Failed to load spreadsheets
          </Alert>
        )}

        {/* Empty state */}
        {sheets.length === 0 && !error ? (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              py: 10,
              gap: 2,
            }}
          >
            <Box
              sx={{
                width: 80,
                height: 80,
                borderRadius: '20px',
                bgcolor: 'action.hover',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <GridOnIcon sx={{ fontSize: 40, color: 'text.secondary' }} />
            </Box>
            <Typography sx={{ fontSize: 20, fontWeight: 600, color: 'text.primary' }}>
              No boards yet
            </Typography>
            <Typography sx={{ fontSize: 14, color: 'text.secondary', textAlign: 'center', maxWidth: 360 }}>
              Create your first collaborative spreadsheet to start managing work visually
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setDialogOpen(true)}
              sx={{
                bgcolor: '#0073ea',
                textTransform: 'none',
                fontWeight: 600,
                borderRadius: '8px',
                px: 3,
                py: 1,
                mt: 1,
                boxShadow: 'none',
                '&:hover': { bgcolor: '#0060c2' },
              }}
            >
              Create Board
            </Button>
          </Box>
        ) : (
          <Grid container spacing={2}>
            {sheets.map((sheet, idx) => {
              const accentColor = BOARD_COLORS[idx % BOARD_COLORS.length]
              return (
                <Grid item xs={12} sm={6} md={4} key={sheet.id}>
                  <Box
                    sx={{
                      bgcolor: 'background.paper',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      border: '1px solid',
                      borderColor: 'divider',
                      '&:hover': {
                        boxShadow: '0 6px 20px rgba(0,0,0,0.08)',
                        transform: 'translateY(-2px)',
                      },
                      '&:hover .board-delete': { opacity: 1 },
                    }}
                    onClick={() => handleOpenSheet(sheet.id, sheet.name)}
                  >
                    {/* Color accent bar */}
                    <Box sx={{ height: 4, bgcolor: accentColor }} />

                    <Box sx={{ p: 2.5 }}>
                      {/* Board icon + name */}
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mb: 1.5 }}>
                        <Box
                          sx={{
                            width: 36,
                            height: 36,
                            borderRadius: '8px',
                            bgcolor: `${accentColor}15`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <GridOnIcon sx={{ fontSize: 18, color: accentColor }} />
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography
                            sx={{
                              fontSize: 15,
                              fontWeight: 600,
                              color: 'text.primary',
                              lineHeight: 1.3,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {sheet.name}
                          </Typography>
                          {sheet.description && (
                            <Typography
                              sx={{
                                fontSize: 12,
                                color: 'text.secondary',
                                mt: 0.3,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {sheet.description}
                            </Typography>
                          )}
                        </Box>
                      </Box>

                      {/* Footer: updated time + actions */}
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <AccessTimeIcon sx={{ fontSize: 13, color: 'text.disabled' }} />
                          <Typography sx={{ fontSize: 12, color: 'text.disabled' }}>
                            {formatDate(sheet.updated_at)}
                          </Typography>
                        </Box>
                        <IconButton
                          className="board-delete"
                          size="small"
                          onClick={(e) => { e.stopPropagation(); handleDelete(sheet.id) }}
                          aria-label="Delete spreadsheet"
                          sx={{
                            opacity: 0,
                            transition: 'opacity 0.15s',
                            color: 'text.disabled',
                            '&:hover': { color: '#e2445c', bgcolor: isDark ? alpha(theme.palette.error.main, 0.1) : '#ffebee' },
                          }}
                        >
                          <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Box>
                    </Box>
                  </Box>
                </Grid>
              )
            })}
          </Grid>
        )}
      </Box>

      {/* Create Dialog — Monday.com styled */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: '12px', overflow: 'hidden' },
        }}
      >
        {/* Dialog accent bar */}
        <Box sx={{ height: 4, bgcolor: 'primary.main' }} />
        <Box sx={{ px: 3, pt: 3, pb: 1 }}>
          <Typography sx={{ fontSize: 20, fontWeight: 700, color: 'text.primary' }}>
            Create new board
          </Typography>
          <Typography sx={{ fontSize: 13, color: 'text.secondary', mt: 0.5 }}>
            Start collaborating with your team
          </Typography>
        </Box>
        <DialogContent sx={{ px: 3 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, mt: 1 }}>
            <TextField
              label="Board name"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              fullWidth
              autoFocus
              size="small"
              placeholder="e.g. Weekly Schedule, Task Tracker..."
              onKeyDown={e => e.key === 'Enter' && handleCreate()}
              sx={{
                '& .MuiOutlinedInput-root': { borderRadius: '8px' },
              }}
            />
            <TextField
              label="Description (optional)"
              value={newDesc}
              onChange={e => setNewDesc(e.target.value)}
              fullWidth
              size="small"
              multiline
              rows={2}
              placeholder="What is this board for?"
              sx={{
                '& .MuiOutlinedInput-root': { borderRadius: '8px' },
              }}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button
            onClick={() => setDialogOpen(false)}
            sx={{
              textTransform: 'none',
              color: 'text.secondary',
              fontWeight: 500,
              borderRadius: '8px',
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            variant="contained"
            disabled={!newName.trim() || createSheet.isPending}
            sx={{
              bgcolor: '#0073ea',
              textTransform: 'none',
              fontWeight: 600,
              borderRadius: '8px',
              px: 3,
              boxShadow: 'none',
              '&:hover': { bgcolor: '#0060c2' },
            }}
          >
            {createSheet.isPending ? 'Creating...' : 'Create Board'}
          </Button>
        </DialogActions>
      </Dialog>
      {ConfirmDialogComponent}
    </Box>
  )
}

export default Spreadsheets
