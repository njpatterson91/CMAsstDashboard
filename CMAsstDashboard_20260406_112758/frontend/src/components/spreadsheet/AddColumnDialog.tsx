import React, { useState } from 'react'
import {
  Dialog, DialogContent, DialogActions,
  Button, TextField, Box, IconButton, Typography,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import type { ColumnType, CreateColumnData, ColumnConfig } from '../../types/spreadsheet'

interface AddColumnDialogProps {
  open: boolean
  onClose: () => void
  onSave: (data: CreateColumnData) => void
}

const COLUMN_TYPES: { value: ColumnType; label: string; icon: string }[] = [
  { value: 'text', label: 'Text', icon: 'Aa' },
  { value: 'number', label: 'Number', icon: '#' },
  { value: 'date', label: 'Date', icon: '\uD83D\uDCC5' },
  { value: 'dropdown', label: 'Dropdown', icon: '\u25BC' },
  { value: 'person', label: 'Person', icon: '\uD83D\uDC64' },
  { value: 'status', label: 'Status', icon: '\u25CF' },
]

const DEFAULT_STATUS_OPTIONS: { label: string; color: string }[] = [
  { label: 'Not Started', color: '#C4C4C4' },
  { label: 'Working on it', color: '#FDAB3D' },
  { label: 'Stuck', color: '#E2445C' },
  { label: 'Done', color: '#00C875' },
]

const AddColumnDialog: React.FC<AddColumnDialogProps> = ({ open, onClose, onSave }) => {
  const [name, setName] = useState('')
  const [columnType, setColumnType] = useState<ColumnType>('text')
  const [options, setOptions] = useState<{ label: string; color?: string }[]>([])

  const handleTypeChange = (type: ColumnType) => {
    setColumnType(type)
    if (type === 'status') setOptions(DEFAULT_STATUS_OPTIONS)
    else if (type === 'dropdown') setOptions([{ label: 'Option 1' }])
    else setOptions([])
  }

  const handleSave = () => {
    if (!name.trim()) return
    const config: ColumnConfig = {}
    if (columnType === 'dropdown' || columnType === 'status') {
      config.options = options.filter(o => o.label.trim())
    }
    const data: CreateColumnData = {
      name: name.trim(),
      column_type: columnType,
      config: Object.keys(config).length > 0 ? JSON.stringify(config) : undefined,
    }
    onSave(data)
    setName('')
    setColumnType('text')
    setOptions([])
    onClose()
  }

  const addOption = () => {
    setOptions([...options, { label: '', color: columnType === 'status' ? '#579BFC' : undefined }])
  }

  const removeOption = (idx: number) => {
    setOptions(options.filter((_, i) => i !== idx))
  }

  const updateOption = (idx: number, field: 'label' | 'color', value: string) => {
    setOptions(options.map((o, i) => i === idx ? { ...o, [field]: value } : o))
  }

  const showOptions = columnType === 'dropdown' || columnType === 'status'

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: '12px', overflow: 'hidden' } }}
    >
      <Box sx={{ height: 4, bgcolor: '#0073ea' }} />
      <Box sx={{ px: 3, pt: 3, pb: 1 }}>
        <Typography sx={{ fontSize: 18, fontWeight: 700, color: '#323338' }}>
          Add Column
        </Typography>
      </Box>
      <DialogContent sx={{ px: 3 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
          <TextField
            label="Column Name"
            value={name}
            onChange={e => setName(e.target.value)}
            fullWidth
            autoFocus
            size="small"
            onKeyDown={e => e.key === 'Enter' && !showOptions && handleSave()}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
          />

          {/* Type selector as visual grid */}
          <Box>
            <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#676879', mb: 1 }}>Column Type</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {COLUMN_TYPES.map(t => (
                <Box
                  key={t.value}
                  onClick={() => handleTypeChange(t.value)}
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 76,
                    height: 64,
                    borderRadius: '8px',
                    border: '2px solid',
                    borderColor: columnType === t.value ? '#0073ea' : '#e6e9ef',
                    bgcolor: columnType === t.value ? '#e6f4ff' : '#fff',
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                    '&:hover': { borderColor: '#0073ea', bgcolor: '#f5f9ff' },
                  }}
                >
                  <Typography sx={{ fontSize: 18, lineHeight: 1 }}>{t.icon}</Typography>
                  <Typography sx={{ fontSize: 11, fontWeight: 600, color: '#323338', mt: 0.5 }}>{t.label}</Typography>
                </Box>
              ))}
            </Box>
          </Box>

          {showOptions && (
            <Box>
              <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#676879', mb: 1 }}>Options</Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {options.map((opt, idx) => (
                  <Box key={idx} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    <TextField
                      value={opt.label}
                      onChange={e => updateOption(idx, 'label', e.target.value)}
                      size="small"
                      placeholder="Option label"
                      sx={{ flex: 1, '& .MuiOutlinedInput-root': { borderRadius: '6px', height: 34, fontSize: 13 } }}
                    />
                    {columnType === 'status' && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Box
                          sx={{
                            width: 24,
                            height: 24,
                            borderRadius: '4px',
                            bgcolor: opt.color || '#579BFC',
                            cursor: 'pointer',
                            position: 'relative',
                            overflow: 'hidden',
                          }}
                        >
                          <input
                            type="color"
                            value={opt.color || '#579BFC'}
                            onChange={e => updateOption(idx, 'color', e.target.value)}
                            style={{
                              position: 'absolute',
                              top: 0, left: 0,
                              width: '100%', height: '100%',
                              opacity: 0,
                              cursor: 'pointer',
                            }}
                          />
                        </Box>
                        <Box
                          sx={{
                            height: 24,
                            borderRadius: '4px',
                            bgcolor: opt.color || '#579BFC',
                            color: '#fff',
                            fontSize: 11,
                            fontWeight: 600,
                            px: 1,
                            display: 'flex',
                            alignItems: 'center',
                            minWidth: 50,
                          }}
                        >
                          {opt.label || 'Preview'}
                        </Box>
                      </Box>
                    )}
                    <IconButton size="small" onClick={() => removeOption(idx)} sx={{ color: '#c5c7d0', '&:hover': { color: '#e2445c' } }} aria-label="Remove option">
                      <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Box>
                ))}
                <Button
                  size="small"
                  startIcon={<AddIcon sx={{ fontSize: '14px !important' }} />}
                  onClick={addOption}
                  sx={{ textTransform: 'none', color: '#0073ea', fontWeight: 600, fontSize: 12, alignSelf: 'flex-start' }}
                >
                  Add Option
                </Button>
              </Box>
            </Box>
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button onClick={onClose} sx={{ textTransform: 'none', color: '#676879', borderRadius: '8px' }}>Cancel</Button>
        <Button
          onClick={handleSave}
          variant="contained"
          disabled={!name.trim()}
          sx={{
            bgcolor: '#0073ea',
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: '8px',
            boxShadow: 'none',
            '&:hover': { bgcolor: '#0060c2' },
          }}
        >
          Add Column
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default AddColumnDialog
