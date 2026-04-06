import React, { useState } from 'react'
import {
  Menu, MenuItem, ListItemIcon, ListItemText, Divider, TextField, Box,
} from '@mui/material'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'
import EditIcon from '@mui/icons-material/Edit'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import FormatPaintIcon from '@mui/icons-material/FormatPaint'

interface ColumnHeaderMenuProps {
  anchorEl: HTMLElement | null
  open: boolean
  onClose: () => void
  columnName: string
  onRename: (name: string) => void
  onDelete: () => void
  onSortAsc: () => void
  onSortDesc: () => void
  onConditionalFormat: () => void
}

const ColumnHeaderMenu: React.FC<ColumnHeaderMenuProps> = ({
  anchorEl, open, onClose, columnName,
  onRename, onDelete, onSortAsc, onSortDesc, onConditionalFormat,
}) => {
  const [renaming, setRenaming] = useState(false)
  const [newName, setNewName] = useState(columnName)

  const handleRename = () => {
    if (newName.trim() && newName.trim() !== columnName) {
      onRename(newName.trim())
    }
    setRenaming(false)
    onClose()
  }

  const handleClose = () => {
    setRenaming(false)
    setNewName(columnName)
    onClose()
  }

  if (renaming) {
    return (
      <Menu anchorEl={anchorEl} open={open} onClose={handleClose}
        PaperProps={{ sx: { borderRadius: 2, minWidth: 200, p: 1 } }}
      >
        <Box sx={{ px: 1 }}>
          <TextField
            value={newName}
            onChange={e => setNewName(e.target.value)}
            size="small"
            autoFocus
            fullWidth
            onKeyDown={e => {
              if (e.key === 'Enter') handleRename()
              if (e.key === 'Escape') handleClose()
            }}
            onBlur={handleRename}
            sx={{ '& .MuiOutlinedInput-root': { height: 32, fontSize: 13 } }}
          />
        </Box>
      </Menu>
    )
  }

  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={handleClose}
      PaperProps={{
        sx: { borderRadius: 2, minWidth: 180, boxShadow: '0 4px 16px rgba(0,0,0,0.12)' },
      }}
    >
      <MenuItem onClick={() => { setNewName(columnName); setRenaming(true) }}>
        <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
        <ListItemText>Rename</ListItemText>
      </MenuItem>
      <Divider />
      <MenuItem onClick={() => { onSortAsc(); onClose() }}>
        <ListItemIcon><ArrowUpwardIcon fontSize="small" /></ListItemIcon>
        <ListItemText>Sort A → Z</ListItemText>
      </MenuItem>
      <MenuItem onClick={() => { onSortDesc(); onClose() }}>
        <ListItemIcon><ArrowDownwardIcon fontSize="small" /></ListItemIcon>
        <ListItemText>Sort Z → A</ListItemText>
      </MenuItem>
      <Divider />
      <MenuItem onClick={() => { onConditionalFormat(); onClose() }}>
        <ListItemIcon><FormatPaintIcon fontSize="small" /></ListItemIcon>
        <ListItemText>Conditional Format</ListItemText>
      </MenuItem>
      <Divider />
      <MenuItem onClick={() => { onDelete(); onClose() }} sx={{ color: 'error.main' }}>
        <ListItemIcon><DeleteOutlineIcon fontSize="small" sx={{ color: 'error.main' }} /></ListItemIcon>
        <ListItemText>Delete Column</ListItemText>
      </MenuItem>
    </Menu>
  )
}

export default ColumnHeaderMenu
