import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  TextField,
  Button,
  Select,
  MenuItem,
  FormControl,
  FormLabel,
  Checkbox,
  FormControlLabel,
} from '@mui/material'
import type { Note, NoteCategory, NotePriority, CreateNoteData } from '../../types'
import { NOTE_CATEGORIES, NOTE_PRIORITIES } from './noteConstants'

interface NoteFormData {
  title: string
  content: string
  start_date: string
  end_date: string
  all_day: boolean
  category: NoteCategory | ''
  priority: NotePriority
  entity_type: string
  entity_id: number | null
  is_pinned: boolean
}

const DEFAULT_FORM: NoteFormData = {
  title: '',
  content: '',
  start_date: new Date().toISOString().slice(0, 16),
  end_date: '',
  all_day: false,
  category: '',
  priority: 'medium',
  entity_type: '',
  entity_id: null,
  is_pinned: false,
}

interface NoteFormProps {
  open: boolean
  onClose: () => void
  onSave: (data: CreateNoteData, noteId?: number) => void | Promise<void>
  editingNote?: Note | null
  /** Pre-fill entity context, e.g. { entity_type: 'youth', entity_id: 5 } */
  defaultEntity?: { entity_type: string; entity_id: number }
  /** Hide the entity fields when working in a scoped context */
  hideEntityFields?: boolean
  saving?: boolean
}

const NoteForm: React.FC<NoteFormProps> = ({
  open,
  onClose,
  onSave,
  editingNote,
  defaultEntity,
  hideEntityFields = false,
  saving = false,
}) => {
  const [form, setForm] = useState<NoteFormData>(DEFAULT_FORM)

  useEffect(() => {
    if (open) {
      if (editingNote) {
        setForm({
          title: editingNote.title,
          content: editingNote.content || '',
          start_date: new Date(editingNote.start_date).toISOString().slice(0, 16),
          end_date: editingNote.end_date ? new Date(editingNote.end_date).toISOString().slice(0, 16) : '',
          all_day: editingNote.all_day,
          category: (editingNote.category as NoteCategory) || '',
          priority: editingNote.priority,
          entity_type: editingNote.entity_type || '',
          entity_id: editingNote.entity_id,
          is_pinned: editingNote.is_pinned,
        })
      } else {
        setForm({
          ...DEFAULT_FORM,
          start_date: new Date().toISOString().slice(0, 16),
          entity_type: defaultEntity?.entity_type || '',
          entity_id: defaultEntity?.entity_id ?? null,
        })
      }
    }
  }, [open, editingNote, defaultEntity])

  const handleSave = async () => {
    const data: CreateNoteData = {
      title: form.title,
      content: form.content || undefined,
      start_date: form.start_date,
      end_date: form.end_date || undefined,
      all_day: form.all_day,
      category: (form.category as NoteCategory) || undefined,
      priority: form.priority,
      entity_type: form.entity_type || undefined,
      entity_id: form.entity_id ?? undefined,
      is_pinned: form.is_pinned,
    }
    await onSave(data, editingNote?.id)
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{editingNote ? 'Edit Note' : 'Create New Note'}</DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ mt: 0.5 }}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Title *"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </Grid>

          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Content"
              multiline
              rows={4}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Start Date & Time *"
              type="datetime-local"
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              InputLabelProps={{ shrink: true }}
              required
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="End Date & Time"
              type="datetime-local"
              value={form.end_date}
              onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid item xs={12}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={form.all_day}
                  onChange={(e) => setForm({ ...form, all_day: e.target.checked })}
                />
              }
              label="All Day"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={form.is_pinned}
                  onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })}
                />
              }
              label="Pin this note"
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <FormControl fullWidth>
              <FormLabel>Category</FormLabel>
              <Select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as NoteCategory | '' })}
              >
                <MenuItem value="">None</MenuItem>
                {NOTE_CATEGORIES.map((cat) => (
                  <MenuItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6}>
            <FormControl fullWidth>
              <FormLabel>Priority</FormLabel>
              <Select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as NotePriority })}
              >
                {NOTE_PRIORITIES.map((p) => (
                  <MenuItem key={p.value} value={p.value}>
                    {p.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {!hideEntityFields && (
            <>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Entity Type"
                  placeholder="e.g. youth, staff"
                  value={form.entity_type}
                  onChange={(e) => setForm({ ...form, entity_type: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Entity ID"
                  type="number"
                  value={form.entity_id ?? ''}
                  onChange={(e) =>
                    setForm({ ...form, entity_id: e.target.value ? parseInt(e.target.value) : null })
                  }
                />
              </Grid>
            </>
          )}
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} variant="contained" disabled={!form.title || saving}>
          {editingNote ? 'Update' : 'Create'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default NoteForm
