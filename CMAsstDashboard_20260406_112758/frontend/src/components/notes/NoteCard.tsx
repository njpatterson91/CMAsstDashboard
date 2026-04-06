import React from 'react'
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Box,
  Chip,
  IconButton,
  Tooltip,
  Checkbox,
} from '@mui/material'
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  CheckCircle as CompleteIcon,
  Replay as ReopenIcon,
  PushPin as PinIcon,
  PushPinOutlined as PinOutlinedIcon,
  Person as PersonIcon,
} from '@mui/icons-material'
import type { Note } from '../../types'
import { getCategoryLabel, getPriorityColor, getPriorityIcon } from './noteConstants'
import { formatDateTime } from '../../utils/dateUtils'

interface NoteCardProps {
  note: Note
  /** Display name for the linked entity (youth or staff) */
  entityName?: string
  onEdit?: (note: Note) => void
  onDelete?: (id: number) => void
  onToggleComplete?: (note: Note) => void
  onTogglePin?: (id: number) => void
  compact?: boolean
  selected?: boolean
  onToggleSelect?: (id: number) => void
}

const NoteCard: React.FC<NoteCardProps> = ({
  note,
  entityName,
  onEdit,
  onDelete,
  onToggleComplete,
  onTogglePin,
  compact = false,
  selected,
  onToggleSelect,
}) => {
  const isCompleted = note.status === 'completed'


  return (
    <Card
      sx={{
        opacity: isCompleted ? 0.7 : 1,
        borderLeft: note.is_pinned ? '4px solid' : undefined,
        borderLeftColor: note.is_pinned ? 'warning.main' : undefined,
        outline: selected ? '2px solid' : undefined,
        outlineColor: selected ? 'primary.main' : undefined,
      }}
    >
      <CardContent sx={compact ? { p: 1.5, '&:last-child': { pb: 1.5 } } : undefined}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5, flex: 1 }}>
            {onToggleSelect && (
              <Checkbox
                size="small"
                checked={!!selected}
                onChange={() => onToggleSelect(note.id)}
                aria-label={`Select note ${note.title}`}
                sx={{ mt: -0.5, ml: -0.5 }}
              />
            )}
            <Typography
              variant={compact ? 'subtitle2' : 'h6'}
              component="div"
            sx={{ textDecoration: isCompleted ? 'line-through' : 'none', flex: 1, mr: 1 }}
          >
            {note.title}
          </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0 }}>
            <Chip label={note.priority} color={getPriorityColor(note.priority)} icon={getPriorityIcon(note.priority)} size="small" />
            {isCompleted && <Chip label="Done" color="success" size="small" />}
          </Box>
        </Box>

        {note.content && !compact && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            {note.content}
          </Typography>
        )}

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, alignItems: 'center' }}>
          <Typography variant="caption" color="text.secondary">
            📅 {formatDateTime(note.start_date)}
            {note.end_date && ` → ${formatDateTime(note.end_date)}`}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
          {note.category && (
            <Chip label={getCategoryLabel(note.category)} size="small" variant="outlined" />
          )}
          {note.entity_type && (
            <Chip
              icon={<PersonIcon />}
              label={entityName || `${note.entity_type} #${note.entity_id}`}
              size="small"
              variant="outlined"
              color="info"
            />
          )}
        </Box>

        {note.created_by && !compact && (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            By {note.created_by.full_name}
          </Typography>
        )}
      </CardContent>

      <CardActions sx={{ pt: 0, px: compact ? 1 : 2 }}>
        {onTogglePin && (
          <Tooltip title={note.is_pinned ? 'Unpin' : 'Pin'}>
            <IconButton size="small" onClick={() => onTogglePin(note.id)} color={note.is_pinned ? 'warning' : 'default'} aria-label={note.is_pinned ? 'Unpin' : 'Pin'}>
              {note.is_pinned ? <PinIcon fontSize="small" /> : <PinOutlinedIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
        )}
        {onToggleComplete && (
          <Tooltip title={isCompleted ? 'Reopen' : 'Complete'}>
            <IconButton size="small" onClick={() => onToggleComplete(note)} color={isCompleted ? 'default' : 'success'} aria-label={isCompleted ? 'Reopen' : 'Complete'}>
              {isCompleted ? <ReopenIcon fontSize="small" /> : <CompleteIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
        )}
        {onEdit && (
          <IconButton size="small" onClick={() => onEdit(note)} color="primary" aria-label="Edit note">
            <EditIcon fontSize="small" />
          </IconButton>
        )}
        {onDelete && (
          <IconButton size="small" onClick={() => onDelete(note.id)} color="error" aria-label="Delete note">
            <DeleteIcon fontSize="small" />
          </IconButton>
        )}
      </CardActions>
    </Card>
  )
}

export default NoteCard
