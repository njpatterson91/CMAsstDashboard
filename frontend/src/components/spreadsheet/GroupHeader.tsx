import React, { useState } from 'react'
import {
  Box, Typography, IconButton, TextField, Tooltip, Popover,
} from '@mui/material'
import { useTheme, alpha } from '@mui/material/styles'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import AddIcon from '@mui/icons-material/Add'
import type { SpreadsheetGroup } from '../../types/spreadsheet'

const GROUP_COLOR_PALETTE = [
  '#0073ea', '#00c875', '#e2445c', '#fdab3d', '#a25ddc',
  '#579bfc', '#ff642e', '#cab641', '#9cd326', '#037f4c',
  '#225091', '#bb3354', '#ff158a', '#784bd1', '#66ccff',
]

interface GroupHeaderProps {
  group: SpreadsheetGroup
  rowCount: number
  isCollapsed: boolean
  onToggleCollapse: () => void
  onRename: (name: string) => void
  onDelete: () => void
  onAddRow: () => void
  onChangeColor?: (color: string) => void
}

const GroupHeader: React.FC<GroupHeaderProps> = ({
  group, rowCount, isCollapsed,
  onToggleCollapse, onRename, onDelete, onAddRow, onChangeColor,
}) => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(group.name)
  const [colorAnchor, setColorAnchor] = useState<HTMLElement | null>(null)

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
        bgcolor: isDark ? alpha(theme.palette.common.white, 0.03) : '#fafafa',
        borderBottom: '1px solid',
        borderBottomColor: 'divider',
        minHeight: 42,
        cursor: 'pointer',
        userSelect: 'none',
        transition: 'background-color 0.15s',
        '&:hover': {
          bgcolor: isDark ? alpha(theme.palette.common.white, 0.06) : '#f0f1f3',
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

      {/* Color dot — click to change group color */}
      <Box
        onClick={e => { e.stopPropagation(); setColorAnchor(e.currentTarget) }}
        sx={{
          width: 14,
          height: 14,
          borderRadius: '50%',
          bgcolor: groupColor,
          cursor: 'pointer',
          flexShrink: 0,
          transition: 'transform 0.15s',
          '&:hover': { transform: 'scale(1.2)' },
        }}
      />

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
          <IconButton size="small" onClick={onAddRow} sx={{ color: 'text.secondary', '&:hover': { color: groupColor } }} aria-label="Add item">
            <AddIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Delete group">
          <IconButton size="small" onClick={onDelete} sx={{ color: 'text.secondary', '&:hover': { color: '#e2445c' } }} aria-label="Delete group">
            <DeleteOutlineIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Color picker popover */}
      <Popover
        open={Boolean(colorAnchor)}
        anchorEl={colorAnchor}
        onClose={() => setColorAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        PaperProps={{ sx: { borderRadius: 2, p: 1.5, boxShadow: '0 4px 16px rgba(0,0,0,0.12)' } }}
      >
        <Typography sx={{ fontSize: 11, fontWeight: 600, color: 'text.secondary', mb: 1, textTransform: 'uppercase' }}>
          Group Color
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 0.75 }}>
          {GROUP_COLOR_PALETTE.map(color => (
            <Box
              key={color}
              onClick={() => {
                onChangeColor?.(color)
                setColorAnchor(null)
              }}
              sx={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                bgcolor: color,
                cursor: 'pointer',
                border: color === groupColor ? '3px solid' : '2px solid transparent',
                borderColor: color === groupColor ? 'text.primary' : 'transparent',
                transition: 'transform 0.15s',
                '&:hover': { transform: 'scale(1.15)' },
              }}
            />
          ))}
        </Box>
      </Popover>
    </Box>
  )
}

export default GroupHeader
