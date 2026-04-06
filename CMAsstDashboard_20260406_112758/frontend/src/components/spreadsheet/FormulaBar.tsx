import React, { useState, useEffect } from 'react'
import {
  Box, TextField, Typography,
} from '@mui/material'
import FunctionsIcon from '@mui/icons-material/Functions'

interface FormulaBarProps {
  cellValue: string | null
  columnName: string
  rowIndex: number
  isFormula: boolean
  onSubmit: (value: string) => void
}

const FormulaBar: React.FC<FormulaBarProps> = ({
  cellValue, columnName, rowIndex, isFormula, onSubmit,
}) => {
  const [value, setValue] = useState(cellValue || '')
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) setValue(cellValue || '')
  }, [cellValue, focused])

  const handleSubmit = () => {
    onSubmit(value)
    setFocused(false)
  }

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 3,
        py: 0.5,
        bgcolor: '#fff',
        borderBottom: '1px solid #e6e9ef',
        minHeight: 36,
        flexShrink: 0,
      }}
    >
      {/* Cell reference */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.5,
          bgcolor: '#f5f6f8',
          borderRadius: '6px',
          px: 1.5,
          py: 0.4,
          minWidth: 100,
        }}
      >
        {isFormula && <FunctionsIcon sx={{ fontSize: 14, color: '#0073ea' }} />}
        <Typography sx={{ fontSize: 12, fontWeight: 600, color: '#676879', fontFamily: 'monospace' }}>
          {columnName ? `${columnName} : R${rowIndex}` : 'No cell'}
        </Typography>
      </Box>

      {/* Value input */}
      <TextField
        value={value}
        onChange={e => setValue(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={handleSubmit}
        onKeyDown={e => {
          if (e.key === 'Enter') {
            handleSubmit()
            ;(e.target as HTMLElement).blur()
          }
          if (e.key === 'Escape') {
            setValue(cellValue || '')
            setFocused(false)
            ;(e.target as HTMLElement).blur()
          }
        }}
        size="small"
        fullWidth
        placeholder={isFormula ? '=SUM(col_1, col_2)' : 'Cell value'}
        sx={{
          '& .MuiOutlinedInput-root': {
            height: 28,
            fontSize: 13,
            fontFamily: isFormula || (value && value.startsWith('=')) ? 'monospace' : 'inherit',
            borderRadius: '6px',
            '& fieldset': { borderColor: '#e6e9ef' },
            '&:hover fieldset': { borderColor: '#c5c7d0' },
            '&.Mui-focused fieldset': { borderColor: '#0073ea', borderWidth: '1px' },
          },
        }}
      />

      {(value && value.startsWith('=')) && (
        <Typography sx={{ fontSize: 11, color: '#0073ea', fontWeight: 600, whiteSpace: 'nowrap' }}>
          Formula
        </Typography>
      )}
    </Box>
  )
}

export default FormulaBar
