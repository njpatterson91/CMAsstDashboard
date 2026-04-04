import React, { useState, useMemo } from 'react'
import {
  Box,
  Typography,
  Button,
  Paper,
  Grid,
  IconButton,
  Card,
  CardContent,
  Checkbox,
  Toolbar,
} from '@mui/material'
import {
  Add as AddIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from '@mui/icons-material'
import { useNotes } from '../hooks/queries/useNotes'
import {
  useCreateNote,
  useUpdateNote,
  useDeleteNote,
  useCompleteNote,
  useReopenNote,
  useTogglePinNote,
} from '../hooks/mutations/useNoteMutations'
import { NoteCard, NoteForm, NoteFilters, getPriorityColor } from '../components/notes'
import type { NoteFilterState } from '../components/notes'
import { usePersistedFilters } from '../hooks/usePersistedFilters'
import type { Note, CreateNoteData } from '../types'
import { useConfirmDialog } from '../hooks/useConfirmDialog'

const Notes: React.FC = () => {
  // View state
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list')
  const { confirm, ConfirmDialogComponent } = useConfirmDialog()
  const [currentDate, setCurrentDate] = useState(new Date())
  const [filters, setFiltersPartial] = usePersistedFilters<NoteFilterState>('notes', {
    category: '',
    priority: '',
    status: 'active',
    search: '',
  })
  const setFilters = (update: NoteFilterState | ((prev: NoteFilterState) => NoteFilterState)) => {
    if (typeof update === 'function') {
      setFiltersPartial(update(filters))
    } else {
      setFiltersPartial(update)
    }
  }

  // Dialog state
  const [openDialog, setOpenDialog] = useState(false)
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())

  // Query params derived from filters
  const noteParams = useMemo(() => ({
    category: filters.category || undefined,
    priority: filters.priority || undefined,
    status: filters.status || undefined,
    search: filters.search || undefined,
  }), [filters])

  const { data: notes = [], isLoading } = useNotes(noteParams)

  // Mutations
  const createNote = useCreateNote()
  const updateNote = useUpdateNote()
  const deleteNote = useDeleteNote()
  const completeNote = useCompleteNote()
  const reopenNote = useReopenNote()
  const togglePin = useTogglePinNote()

  // ── Handlers ────────────────────────────────────────────────
  const handleOpenDialog = (note?: Note) => {
    setEditingNote(note ?? null)
    setOpenDialog(true)
  }

  const handleCloseDialog = () => {
    setOpenDialog(false)
    setEditingNote(null)
  }

  const handleSave = async (data: CreateNoteData, noteId?: number) => {
    if (noteId) {
      await updateNote.mutateAsync({ id: noteId, ...data })
    } else {
      await createNote.mutateAsync(data)
    }
    handleCloseDialog()
  }

  const handleDelete = async (id: number) => {
    const ok = await confirm({ title: 'Delete Note', message: 'Are you sure you want to delete this note?' })
    if (!ok) return
    await deleteNote.mutateAsync(id)
  }

  const handleToggleComplete = async (note: Note) => {
    if (note.status === 'completed') {
      await reopenNote.mutateAsync(note.id)
    } else {
      await completeNote.mutateAsync(note.id)
    }
  }

  const handleTogglePin = async (id: number) => {
    await togglePin.mutateAsync(id)
  }

  const handleToggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleSelectAll = () => {
    if (selectedIds.size === notes.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(notes.map((n) => n.id)))
    }
  }

  const handleBulkDelete = async () => {
    const ok = await confirm({ title: 'Delete Notes', message: `Delete ${selectedIds.size} selected note(s)?` })
    if (!ok) return
    await Promise.all(Array.from(selectedIds).map((id) => deleteNote.mutateAsync(id)))
    setSelectedIds(new Set())
  }

  const handleBulkComplete = async () => {
    const toComplete = notes.filter((n) => selectedIds.has(n.id) && n.status !== 'completed')
    await Promise.all(toComplete.map((n) => completeNote.mutateAsync(n.id)))
    setSelectedIds(new Set())
  }

  // ── Calendar helpers ────────────────────────────────────────
  const isSameDay = (d1: Date, d2: Date) =>
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()

  const getNotesForDate = (date: Date) =>
    notes.filter((n) => isSameDay(new Date(n.start_date), date))

  const getDaysInMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  const getFirstDayOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1).getDay()

  // ── List view ───────────────────────────────────────────────
  const renderListView = () => (
    <Box>
      {notes.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="textSecondary">No notes found. Create your first note!</Typography>
        </Paper>
      ) : (
        <>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1, gap: 1 }}>
            <Checkbox
              indeterminate={selectedIds.size > 0 && selectedIds.size < notes.length}
              checked={notes.length > 0 && selectedIds.size === notes.length}
              onChange={handleSelectAll}
              aria-label="Select all notes"
            />
            <Typography variant="body2" color="textSecondary">
              {selectedIds.size > 0 ? `${selectedIds.size} selected` : 'Select all'}
            </Typography>
          </Box>

          {selectedIds.size > 0 && (
            <Toolbar
              sx={{
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                borderRadius: 1,
                mb: 2,
                minHeight: '48px !important',
                px: 2,
                display: 'flex',
                gap: 1,
              }}
            >
              <Typography sx={{ flex: 1 }}>{selectedIds.size} selected</Typography>
              <Button size="small" variant="outlined" color="inherit" onClick={handleBulkComplete}>
                Mark Complete
              </Button>
              <Button size="small" variant="outlined" color="inherit" onClick={handleBulkDelete}>
                Delete Selected
              </Button>
              <Button size="small" variant="outlined" color="inherit" onClick={() => setSelectedIds(new Set())}>
                Clear
              </Button>
            </Toolbar>
          )}

          <Grid container spacing={2}>
            {notes.map((note) => (
              <Grid item xs={12} md={6} key={note.id}>
                <NoteCard
                  note={note}
                  onEdit={handleOpenDialog}
                  onDelete={handleDelete}
                  onToggleComplete={handleToggleComplete}
                  onTogglePin={handleTogglePin}
                  selected={selectedIds.has(note.id)}
                  onToggleSelect={handleToggleSelect}
                />
              </Grid>
            ))}
          </Grid>
        </>
      )}
    </Box>
  )

  // ── Calendar view ───────────────────────────────────────────
  const renderCalendarView = () => {
    const daysInMonth = getDaysInMonth(currentDate)
    const firstDay = getFirstDayOfMonth(currentDate)
    const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    const today = new Date()

    const calendarDays: (number | null)[] = []
    for (let i = 0; i < firstDay; i++) calendarDays.push(null)
    for (let day = 1; day <= daysInMonth; day++) calendarDays.push(day)

    return (
      <Box>
        <Paper sx={{ p: 2, mb: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <IconButton onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))} aria-label="Previous month">
              <ChevronLeftIcon />
            </IconButton>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <Typography variant="h5" sx={{ fontWeight: 600 }}>{monthName}</Typography>
              <Button size="small" variant="outlined" onClick={() => setCurrentDate(new Date())}>Today</Button>
            </Box>
            <IconButton onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))} aria-label="Next month">
              <ChevronRightIcon />
            </IconButton>
          </Box>
        </Paper>

        <Paper sx={{ p: 2 }}>
          <Grid container spacing={1}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <Grid item xs={12 / 7} key={day}>
                <Typography variant="subtitle2" align="center" sx={{ fontWeight: 600, py: 1 }}>{day}</Typography>
              </Grid>
            ))}

            {calendarDays.map((day, idx) => {
              if (day === null) return <Grid item xs={12 / 7} key={`e-${idx}`} sx={{ minHeight: 100 }} />

              const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day)
              const dayNotes = getNotesForDate(date)
              const isToday = isSameDay(date, today)

              return (
                <Grid item xs={12 / 7} key={day}>
                  <Card sx={{
                    minHeight: 100,
                    backgroundColor: isToday ? 'action.selected' : 'background.paper',
                    border: isToday ? 2 : 1,
                    borderColor: isToday ? 'primary.main' : 'divider',
                    '&:hover': { backgroundColor: 'action.hover' },
                  }}>
                    <CardContent sx={{ p: 1, '&:last-child': { pb: 1 } }}>
                      <Typography variant="body2" sx={{ fontWeight: isToday ? 600 : 400, mb: 0.5 }}>{day}</Typography>
                      {dayNotes.length > 0 && (
                        <Box>
                          {dayNotes.slice(0, 3).map((note) => (
                            <Box
                              key={note.id}
                              onClick={() => handleOpenDialog(note)}
                              sx={{
                                mb: 0.5, p: 0.5, borderRadius: 1,
                                backgroundColor: `${getPriorityColor(note.priority)}.light`,
                                cursor: 'pointer',
                                '&:hover': { opacity: 0.8 },
                              }}
                            >
                              <Typography variant="caption" sx={{
                                display: 'block', fontSize: '0.7rem',
                                textDecoration: note.status === 'completed' ? 'line-through' : 'none',
                                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                              }}>
                                {note.title}
                              </Typography>
                            </Box>
                          ))}
                          {dayNotes.length > 3 && (
                            <Typography variant="caption" color="textSecondary">+{dayNotes.length - 3} more</Typography>
                          )}
                        </Box>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              )
            })}
          </Grid>
        </Paper>
      </Box>
    )
  }

  // ── Main render ─────────────────────────────────────────────
  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>Planner</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenDialog()}>New Note</Button>
      </Box>

      <NoteFilters
        filters={filters}
        onChange={setFilters}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        showViewToggle
      />

      {isLoading ? (
        <Typography>Loading...</Typography>
      ) : viewMode === 'list' ? (
        renderListView()
      ) : (
        renderCalendarView()
      )}

      <NoteForm
        open={openDialog}
        onClose={handleCloseDialog}
        onSave={handleSave}
        editingNote={editingNote}
        saving={createNote.isPending || updateNote.isPending}
      />
      {ConfirmDialogComponent}
    </Box>
  )
}

export default Notes