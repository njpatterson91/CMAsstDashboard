import React, { useState, useEffect } from 'react'
import {
  Dialog, DialogContent, DialogActions,
  Button, TextField, Select, MenuItem, FormControl,
  InputLabel, Box, Typography, IconButton,
  SelectChangeEvent,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import FormatPaintIcon from '@mui/icons-material/FormatPaint'
import type { SpreadsheetColumn } from '../../types/spreadsheet'

export interface ConditionalFormatRule {
  condition: 'equals' | 'contains' | 'greater_than' | 'less_than' | 'is_empty' | 'is_not_empty'
  value: string
  backgroundColor: string
  textColor: string
}

interface ConditionalFormatDialogProps {
  open: boolean
  onClose: () => void
  column: SpreadsheetColumn | null
  existingRules: ConditionalFormatRule[]
  onSave: (rules: ConditionalFormatRule[]) => void
}

const CONDITION_OPTIONS: { value: ConditionalFormatRule['condition']; label: string }[] = [
  { value: 'equals', label: 'Equals' },
  { value: 'contains', label: 'Contains' },
  { value: 'greater_than', label: 'Greater than' },
  { value: 'less_than', label: 'Less than' },
  { value: 'is_empty', label: 'Is empty' },
  { value: 'is_not_empty', label: 'Is not empty' },
]

const PRESET_COLORS = [
  { bg: '#d4f5e2', text: '#037f4c', label: 'Green' },
  { bg: '#fdebdb', text: '#d44000', label: 'Orange' },
  { bg: '#fde4e4', text: '#d83a52', label: 'Red' },
  { bg: '#dbeafe', text: '#0073ea', label: 'Blue' },
  { bg: '#ede4f5', text: '#7b2cbf', label: 'Purple' },
  { bg: '#fef3cd', text: '#c48a00', label: 'Yellow' },
]

const ConditionalFormatDialog: React.FC<ConditionalFormatDialogProps> = ({
  open, onClose, column, existingRules, onSave,
}) => {
  const [rules, setRules] = useState<ConditionalFormatRule[]>(existingRules)

  // Sync rules when dialog reopens with different rules
  useEffect(() => {
    setRules(existingRules)
  }, [existingRules])

  const handleAddRule = () => {
    setRules([...rules, {
      condition: 'equals',
      value: '',
      backgroundColor: PRESET_COLORS[rules.length % PRESET_COLORS.length].bg,
      textColor: PRESET_COLORS[rules.length % PRESET_COLORS.length].text,
    }])
  }

  const handleRemoveRule = (idx: number) => {
    setRules(rules.filter((_, i) => i !== idx))
  }

  const handleRuleChange = (idx: number, field: keyof ConditionalFormatRule, value: string) => {
    const updated = [...rules]
    updated[idx] = { ...updated[idx], [field]: value }
    setRules(updated)
  }

  const handleSave = () => {
    onSave(rules)
    onClose()
  }

  const needsValue = (condition: ConditionalFormatRule['condition']) =>
    !['is_empty', 'is_not_empty'].includes(condition)

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '12px',
          overflow: 'hidden',
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
        },
      }}
    >
      {/* Accent bar */}
      <Box sx={{ height: 4, background: 'linear-gradient(90deg, #0073ea, #00c875)' }} />

      {/* Header */}
      <Box sx={{ px: 3, pt: 2.5, pb: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box sx={{
          width: 36, height: 36, borderRadius: '8px', display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          background: 'linear-gradient(135deg, #0073ea15, #00c87515)',
        }}>
          <FormatPaintIcon sx={{ fontSize: 20, color: '#0073ea' }} />
        </Box>
        <Box>
          <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#323338' }}>
            Conditional Formatting
          </Typography>
          {column && (
            <Typography sx={{ fontSize: 12, color: '#676879' }}>
              Column: {column.name}
            </Typography>
          )}
        </Box>
      </Box>

      <DialogContent sx={{ px: 3, pb: 2 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {rules.length === 0 && (
            <Box sx={{
              textAlign: 'center', py: 4, px: 2,
              background: '#f6f7fb', borderRadius: '10px', border: '1px dashed #c5c7d0',
            }}>
              <FormatPaintIcon sx={{ fontSize: 36, color: '#c5c7d0', mb: 1 }} />
              <Typography sx={{ fontSize: 13, color: '#676879', lineHeight: 1.5 }}>
                No rules yet. Add a rule to highlight<br />cells based on their values.
              </Typography>
            </Box>
          )}

          {rules.map((rule, idx) => (
            <Box
              key={idx}
              sx={{
                display: 'flex', flexDirection: 'column', gap: 1.5,
                p: 2, background: '#fff', border: '1px solid #e6e9ef',
                borderRadius: '10px', position: 'relative',
                borderLeft: `4px solid ${rule.backgroundColor}`,
                transition: 'box-shadow 0.15s ease',
                '&:hover': { boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
              }}
            >
              {/* Rule header */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{
                  px: 1.5, py: 0.5, borderRadius: '6px', fontSize: 12, fontWeight: 600,
                  backgroundColor: rule.backgroundColor, color: rule.textColor,
                  display: 'inline-flex', alignItems: 'center',
                }}>
                  Rule {idx + 1}
                </Box>
                <Box sx={{ flex: 1 }} />
                <IconButton
                  size="small"
                  onClick={() => handleRemoveRule(idx)}
                  aria-label="Remove rule"
                  sx={{
                    color: '#c5c7d0', opacity: 0, transition: 'opacity 0.15s',
                    '.MuiBox-root:hover > &': { opacity: 1 },
                    '&:hover': { color: '#e2445c', opacity: 1 },
                  }}
                >
                  <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Box>

              {/* Condition row */}
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <FormControl size="small" sx={{ minWidth: 150 }}>
                  <InputLabel sx={{ fontSize: 13 }}>Condition</InputLabel>
                  <Select
                    value={rule.condition}
                    label="Condition"
                    onChange={(e: SelectChangeEvent) => handleRuleChange(idx, 'condition', e.target.value)}
                    sx={{
                      borderRadius: '8px', fontSize: 13,
                      '& .MuiOutlinedInput-notchedOutline': { borderColor: '#e6e9ef' },
                      '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#c5c7d0' },
                      '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#0073ea' },
                    }}
                  >
                    {CONDITION_OPTIONS.map(opt => (
                      <MenuItem key={opt.value} value={opt.value} sx={{ fontSize: 13 }}>
                        {opt.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                {needsValue(rule.condition) && (
                  <TextField
                    value={rule.value}
                    onChange={e => handleRuleChange(idx, 'value', e.target.value)}
                    size="small"
                    placeholder="Enter value..."
                    sx={{
                      flex: 1,
                      '& .MuiOutlinedInput-root': {
                        borderRadius: '8px', fontSize: 13,
                        '& fieldset': { borderColor: '#e6e9ef' },
                        '&:hover fieldset': { borderColor: '#c5c7d0' },
                        '&.Mui-focused fieldset': { borderColor: '#0073ea' },
                      },
                    }}
                  />
                )}
              </Box>

              {/* Color picker row */}
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <Typography sx={{ fontSize: 12, color: '#676879', fontWeight: 500, minWidth: 48 }}>
                  Style:
                </Typography>
                <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center' }}>
                  {PRESET_COLORS.map((c) => (
                    <Box
                      key={c.label}
                      onClick={() => {
                        handleRuleChange(idx, 'backgroundColor', c.bg)
                        handleRuleChange(idx, 'textColor', c.text)
                      }}
                      title={c.label}
                      sx={{
                        width: 22, height: 22, borderRadius: '6px',
                        backgroundColor: c.bg, cursor: 'pointer',
                        border: rule.backgroundColor === c.bg
                          ? `2px solid ${c.text}` : '2px solid transparent',
                        transition: 'transform 0.12s ease',
                        '&:hover': { transform: 'scale(1.15)' },
                      }}
                    />
                  ))}
                </Box>
                <Box sx={{ flex: 1 }} />
                {/* Preview */}
                <Box sx={{
                  px: 1.5, py: 0.5, borderRadius: '6px', fontSize: 11, fontWeight: 600,
                  backgroundColor: rule.backgroundColor, color: rule.textColor,
                }}>
                  Preview
                </Box>
              </Box>
            </Box>
          ))}

          {/* Add rule button */}
          <Box
            onClick={handleAddRule}
            sx={{
              display: 'flex', alignItems: 'center', gap: 1,
              py: 1.5, px: 2, borderRadius: '10px', cursor: 'pointer',
              border: '1px dashed #c5c7d0', color: '#676879',
              transition: 'all 0.15s ease',
              '&:hover': {
                borderColor: '#0073ea', color: '#0073ea', background: '#0073ea08',
              },
            }}
          >
            <AddIcon sx={{ fontSize: 18 }} />
            <Typography sx={{ fontSize: 13, fontWeight: 500 }}>Add rule</Typography>
          </Box>
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, pt: 0 }}>
        <Button
          onClick={onClose}
          sx={{
            textTransform: 'none', fontWeight: 500, fontSize: 13,
            color: '#676879', borderRadius: '8px', px: 2.5,
            '&:hover': { background: '#f6f7fb' },
          }}
        >
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          disableElevation
          sx={{
            textTransform: 'none', fontWeight: 600, fontSize: 13,
            borderRadius: '8px', px: 3,
            backgroundColor: '#0073ea',
            '&:hover': { backgroundColor: '#0060c2' },
          }}
        >
          Save Rules
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ConditionalFormatDialog
