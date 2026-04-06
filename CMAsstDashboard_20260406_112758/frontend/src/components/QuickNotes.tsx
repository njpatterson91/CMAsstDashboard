import React, { useContext, useState } from 'react'
import { useTheme } from '@mui/material/styles'
import {
  Box,
  Paper,
  Typography,
  IconButton,
  TextField,
  Button,
  Fab,
  Badge,
  Collapse,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Autocomplete,
  Chip,
  Divider,
  Tooltip,
  CircularProgress,
} from '@mui/material'
import {
  EditNote as NoteIcon,
  Close as CloseIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  CheckCircle as CompleteIcon,
  CheckCircleOutline as UncompleteIcon,
  ExpandLess as ExpandLessIcon,
  Person as PersonIcon,
  Edit as EditIcon,
} from '@mui/icons-material'
import { useNotes } from '../hooks/queries/useNotes'
import { useYouth } from '../hooks/queries/useYouth'
import {
  useCreateNote,
  useUpdateNote,
  useDeleteNote,
  useCompleteNote,
  useReopenNote,
} from '../hooks/mutations/useNoteMutations'
import type { Note, Youth } from '../types'
import { AuthContext } from '../context/AuthContext'

const QuickNotes: React.FC = () => {
  const theme = useTheme()
  const authContext = useContext(AuthContext)
  const userId = authContext?.user?.id
  const [open, setOpen] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [selectedYouth, setSelectedYouth] = useState<Youth | null>(null)
  const [filter, setFilter] = useState<'all' | 'general' | 'youth'>('all')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editContent, setEditContent] = useState('')
  const [editYouth, setEditYouth] = useState<Youth | null>(null)

  // React Query — data fetching
  const { data: notes = [], isLoading: loading } = useNotes(
    open ? { status: 'active', category: 'quick_note', created_by_user_id: userId } : undefined,
  )
  const { data: allYouth = [] } = useYouth()
  const youths = allYouth
    .filter((y) => y.status === 0 || y.status === undefined)
    .sort((a, b) => a.last_name.localeCompare(b.last_name))

  // Mutations
  const createNote = useCreateNote()
  const updateNote = useUpdateNote()
  const deleteNote = useDeleteNote()
  const completeNote = useCompleteNote()
  const reopenNote = useReopenNote()

  const handleSave = async () => {
    if (!title.trim()) return
    await createNote.mutateAsync({
      title: title.trim(),
      content: content.trim() || undefined,
      start_date: new Date().toISOString(),
      category: 'quick_note',
      priority: 'medium',
      all_day: true,
      entity_type: selectedYouth ? 'youth' : undefined,
      entity_id: selectedYouth?.id ?? undefined,
    })
    setTitle('')
    setContent('')
    setSelectedYouth(null)
    setShowForm(false)
  }

  const handleStartEdit = (note: Note) => {
    setEditingId(note.id)
    setEditTitle(note.title)
    setEditContent(note.content || '')
    setEditYouth(note.entity_type === 'youth' && note.entity_id
      ? youths.find((y) => y.id === note.entity_id) ?? null
      : null)
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditTitle('')
    setEditContent('')
    setEditYouth(null)
  }

  const handleSaveEdit = async () => {
    if (!editingId || !editTitle.trim()) return
    await updateNote.mutateAsync({
      id: editingId,
      title: editTitle.trim(),
      content: editContent.trim() || undefined,
      entity_type: editYouth ? 'youth' : undefined,
      entity_id: editYouth?.id ?? undefined,
    })
    handleCancelEdit()
  }

  const handleToggleComplete = async (note: Note) => {
    if (note.status === 'completed') {
      await reopenNote.mutateAsync(note.id)
    } else {
      await completeNote.mutateAsync(note.id)
    }
  }

  const handleDelete = async (id: number) => {
    await deleteNote.mutateAsync(id)
  }

  const filteredNotes = notes.filter((n) => {
    if (filter === 'general') return !n.entity_id
    if (filter === 'youth') return n.entity_type === 'youth'
    return true
  })

  const activeCount = notes.filter((n) => n.status === 'active').length

  return (
    <>
      {/* Floating Action Button */}
      <Fab
        color="primary"
        onClick={() => setOpen(!open)}
        sx={{
          position: 'fixed',
          bottom: 68,
          right: 24,
          zIndex: 1300,
          width: 56,
          height: 56,
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
        }}
      >
        <Badge
          badgeContent={activeCount}
          color="error"
          sx={{ '& .MuiBadge-badge': { top: -4, right: -4 } }}
        >
          {open ? <CloseIcon /> : <NoteIcon />}
        </Badge>
      </Fab>

      {/* Popup Panel */}
      <Collapse in={open} timeout={200}>
        <Paper
          elevation={8}
          sx={{
            position: 'fixed',
            bottom: 134,
            right: 24,
            width: 380,
            maxHeight: 'calc(100vh - 160px)',
            zIndex: 1300,
            borderRadius: 2,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Header */}
          <Box
            sx={{
              px: 2, py: 1.5,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>Quick Notes</Typography>
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              <Tooltip title="New Note">
                <IconButton size="small" sx={{ color: 'inherit' }} onClick={() => setShowForm(!showForm)} aria-label="New note">
                  {showForm ? <ExpandLessIcon /> : <AddIcon />}
                </IconButton>
              </Tooltip>
              <IconButton size="small" sx={{ color: 'inherit' }} onClick={() => setOpen(false)} aria-label="Close quick notes">
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>

          {/* New Note Form */}
          <Collapse in={showForm}>
            <Box sx={{ p: 2, bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)' }}>
              <TextField
                placeholder="Note title..."
                size="small"
                fullWidth
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                sx={{ mb: 1 }}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && title.trim()) handleSave()
                }}
              />
              <TextField
                placeholder="Details (optional)..."
                size="small"
                fullWidth
                multiline
                minRows={2}
                maxRows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                sx={{ mb: 1 }}
              />
              <Autocomplete
                size="small"
                options={youths}
                getOptionLabel={(y) => `${y.last_name}, ${y.first_name}`}
                value={selectedYouth}
                onChange={(_, v) => setSelectedYouth(v)}
                renderInput={(params) => (
                  <TextField {...params} placeholder="Link to youth (optional)" />
                )}
                sx={{ mb: 1.5 }}
              />
              <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                <Button
                  size="small"
                  onClick={() => {
                    setShowForm(false)
                    setTitle('')
                    setContent('')
                    setSelectedYouth(null)
                  }}
                >
                  Cancel
                </Button>
                <Button
                  size="small"
                  variant="contained"
                  onClick={handleSave}
                  disabled={!title.trim() || createNote.isPending}
                  startIcon={createNote.isPending ? <CircularProgress size={16} /> : undefined}
                >
                  Save
                </Button>
              </Box>
            </Box>
            <Divider />
          </Collapse>

          {/* Filter Chips */}
          <Box sx={{ px: 2, py: 1, display: 'flex', gap: 0.5 }}>
            {(['all', 'general', 'youth'] as const).map((f) => (
              <Chip
                key={f}
                label={f === 'all' ? 'All' : f === 'general' ? 'General' : 'Youth'}
                size="small"
                variant={filter === f ? 'filled' : 'outlined'}
                color={filter === f ? 'primary' : 'default'}
                onClick={() => setFilter(f)}
              />
            ))}
          </Box>

          <Divider />

          {/* Notes List */}
          <Box sx={{ overflow: 'auto', flexGrow: 1, maxHeight: 400 }}>
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress size={28} />
              </Box>
            ) : filteredNotes.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                <NoteIcon sx={{ fontSize: 40, mb: 1, opacity: 0.4 }} />
                <Typography variant="body2">No notes yet</Typography>
                <Button size="small" onClick={() => setShowForm(true)} sx={{ mt: 1 }}>
                  Add one
                </Button>
              </Box>
            ) : (
              <List dense disablePadding>
                {filteredNotes.map((note, idx) => {
                  const isCompleted = note.status === 'completed'
                  const isEditing = editingId === note.id
                  return (
                    <React.Fragment key={note.id}>
                      {idx > 0 && <Divider component="li" />}
                      {isEditing ? (
                        <Box sx={{ p: 2, bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)' }}>
                          <TextField
                            placeholder="Note title..."
                            size="small"
                            fullWidth
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            sx={{ mb: 1 }}
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey && editTitle.trim()) handleSaveEdit()
                              if (e.key === 'Escape') handleCancelEdit()
                            }}
                          />
                          <TextField
                            placeholder="Details (optional)..."
                            size="small"
                            fullWidth
                            multiline
                            minRows={2}
                            maxRows={4}
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            sx={{ mb: 1 }}
                          />
                          <Autocomplete
                            size="small"
                            options={youths}
                            getOptionLabel={(y) => `${y.last_name}, ${y.first_name}`}
                            value={editYouth}
                            onChange={(_, v) => setEditYouth(v)}
                            renderInput={(params) => (
                              <TextField {...params} placeholder="Link to youth (optional)" />
                            )}
                            sx={{ mb: 1.5 }}
                          />
                          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                            <Button size="small" onClick={handleCancelEdit}>Cancel</Button>
                            <Button
                              size="small"
                              variant="contained"
                              onClick={handleSaveEdit}
                              disabled={!editTitle.trim() || updateNote.isPending}
                              startIcon={updateNote.isPending ? <CircularProgress size={16} /> : undefined}
                            >
                              Save
                            </Button>
                          </Box>
                        </Box>
                      ) : (
                        <ListItem
                          sx={{
                            py: 1, px: 2,
                            opacity: isCompleted ? 0.5 : 1,
                            '&:hover': { bgcolor: theme.palette.action.hover },
                          }}
                        >
                          <ListItemText
                            primary={
                              <Typography
                                variant="body2"
                                sx={{
                                  fontWeight: 500,
                                  textDecoration: isCompleted ? 'line-through' : 'none',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {note.title}
                              </Typography>
                            }
                            secondary={
                              <Box>
                                {note.content && (
                                  <Typography
                                    variant="caption"
                                    sx={{
                                      display: 'block',
                                      color: 'text.secondary',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                      maxWidth: 220,
                                    }}
                                  >
                                    {note.content}
                                  </Typography>
                                )}
                                {note.entity_type === 'youth' && note.entity_id && (
                                  <Chip
                                    icon={<PersonIcon />}
                                    label={
                                      youths.find((y) => y.id === note.entity_id)
                                        ? `${youths.find((y) => y.id === note.entity_id)!.last_name}, ${youths.find((y) => y.id === note.entity_id)!.first_name}`
                                        : `Youth #${note.entity_id}`
                                    }
                                    size="small"
                                    variant="outlined"
                                    color="info"
                                    sx={{ mt: 0.5, height: 22, '& .MuiChip-label': { fontSize: '0.7rem' } }}
                                  />
                                )}
                              </Box>
                            }
                          />
                          <ListItemSecondaryAction>
                            <Tooltip title="Edit">
                              <IconButton size="small" onClick={() => handleStartEdit(note)} color="primary" aria-label="Edit note">
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title={isCompleted ? 'Mark active' : 'Mark complete'}>
                              <IconButton
                                size="small"
                                onClick={() => handleToggleComplete(note)}
                                color={isCompleted ? 'success' : 'default'}
                                aria-label={isCompleted ? 'Mark active' : 'Mark complete'}
                              >
                                {isCompleted ? <CompleteIcon fontSize="small" /> : <UncompleteIcon fontSize="small" />}
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete">
                              <IconButton size="small" onClick={() => handleDelete(note.id)} color="error" aria-label="Delete note">
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </ListItemSecondaryAction>
                        </ListItem>
                      )}
                    </React.Fragment>
                  )
                })}
              </List>
            )}
          </Box>
        </Paper>
      </Collapse>
    </>
  )
}

export default QuickNotes
