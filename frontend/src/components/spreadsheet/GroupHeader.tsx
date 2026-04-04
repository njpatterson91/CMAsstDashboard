import React, { useState } from 'react'
import {
  Box, Typography, IconButton, TextField, Tooltip,
} from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import AddIcon from '@mui/icons-material/Add'
import type { SpreadsheetGroup } from '../../types/spreadsheet'

interface GroupHeaderProps {
  group: SpreadsheetGroup
  rowCount: number
  isCollapsed: boolean
  onToggleCollapse: () => void
  onRename: (name: string) => void
  onDelete: () => void
  onAddRow: () => void
}

const GroupHeader: React.FC<GroupHeaderProps> = ({
  group, rowCount, isCollapsed,
  onToggleCollapse, onRename, onDelete, onAddRow,
}) => {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(group.name)

  const handleSave = () => {
    if (name.trim() && name.trim() !== group.name) {
      onRename(name.trim())
    }
    setEditing(false)
  }

  const handleCancel = () => {
    setName(group.name)
    setEditing(false)
  }

  const groupColor = group.color || '#0073ea'

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        px: 1.5,
        py: 0.75,
        borderLeft: `6px solid ${groupColor}`,
        bgcolor: '#fafafa',
        borderBottom: '1px solid #e6e9ef',
        minHeight: 42,
        cursor: 'pointer',
        userSelect: 'none',
        transition: 'background-color 0.15s',
        '&:hover': {
          bgcolor: '#f0f1f3',
        },
        '&:hover .group-actions': {
          opacity: 1,
        },
      }}
      onClick={onToggleCollapse}
    >
      {/* Collapse chevron */}
      <Box sx={{ display: 'flex', alignItems: 'center', color: groupColor, transition: 'transform 0.2s' }}>
        {isCollapsed
          ? <ChevronRightIcon sx={{ fontSize: 20 }} />
          : <ExpandMoreIcon sx={{ fontSize: 20 }} />
        }
      </Box>

      {/* Group name */}
      {editing ? (
        <Box
          sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
          onClick={e => e.stopPropagation()}
        >
          <TextField
            value={name}
            onChange={e => setName(e.target.value)}
            size="small"
            autoFocus
            onKeyDown={e => {
              if (e.key === 'Enter') handleSave()
              if (e.key === 'Escape') handleCancel()
            }}
            onBlur={handleSave}
            sx={{
              '& .MuiOutlinedInput-root': {
                height: 28,
                fontSize: 15,
                fontWeight: 700,
                color: groupColor,
                '& fieldset': { borderColor: groupColor },
              },
              minWidth: 160,
            }}
          />
        </Box>
      ) : (
        <Typography
          sx={{
            fontSize: 15,
            fontWeight: 700,
            color: groupColor,
            cursor: 'text',
            lineHeight: 1.3,
            '&:hover': { textDecoration: 'underline' },
          }}
          onClick={e => { e.stopPropagation(); setEditing(true) }}
        >
          {group.name}
        </Typography>
      )}

      {/* Item count badge */}
      <Box
        sx={{
          fontSize: 11,
          fontWeight: 600,
          color: '#fff',
          bgcolor: groupColor,
          borderRadius: '10px',
          px: 0.9,
          py: 0.1,
          lineHeight: '18px',
          ml: 0.5,
          minWidth: 20,
          textAlign: 'center',
        }}
      >
        {rowCount}
      </Box>

      <Box sx={{ flex: 1 }} />

      {/* Action icons — visible on hover */}
      <Box
        className="group-actions"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.25,
          opacity: 0,
          transition: 'opacity 0.15s',
        }}
        onClick={e => e.stopPropagation()}
      >
        <Tooltip title="Add item">
          <IconButton size="small" onClick={onAddRow} sx={{ color: '#676879', '&:hover': { color: groupColor } }} aria-label="Add item">
            <AddIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Delete group">
          <IconButton size="small" onClick={onDelete} sx={{ color: '#676879', '&:hover': { color: '#e2445c' } }} aria-label="Delete group">
            <DeleteOutlineIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  )
}

export default GroupHeader
