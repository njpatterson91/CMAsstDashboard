import React, { useState } from 'react'
import {
  Table,
  TableContainer,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Button,
  Chip,
  Typography,
  Checkbox,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material'
import { Writeup, OffenseCategory, Youth } from '../../types'
import { getYouthName } from '../../utils/nameHelpers'
import { formatDateAbsolute } from '../../utils/dateUtils'
import YouthQuickPreview from '../youth/YouthQuickPreview'

interface WriteupTableProps {
  writeups: Writeup[]
  youths: Youth[]
  offenseCategories: OffenseCategory[]
  onEdit: (writeup: Writeup) => void
  onDelete: (id: number) => void
  /** Called when selection changes. If omitted, checkboxes are hidden. */
  onSelectionChange?: (selectedIds: number[]) => void
}

export const WriteupTable: React.FC<WriteupTableProps> = ({
  writeups,
  youths,
  offenseCategories,
  onEdit,
  onDelete,
  onSelectionChange,
}) => {
  const theme = useTheme()
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      onSelectionChange?.(Array.from(next))
      return next
    })
  }

  const toggleAll = () => {
    if (selectedIds.size === writeups.length) {
      setSelectedIds(new Set())
      onSelectionChange?.([])
    } else {
      const all = new Set(writeups.map((w) => w.id))
      setSelectedIds(all)
      onSelectionChange?.(Array.from(all))
    }
  }

  const getOffenseName = (categoryId: number | undefined) => {
    if (!categoryId) return 'Unknown'
    const category = offenseCategories.find((c) => c.id === categoryId)
    return category ? category.category_name : 'Unknown'
  }

  const getOffensePoints = (categoryId: number | undefined) => {
    if (!categoryId) return 0
    const category = offenseCategories.find((c) => c.id === categoryId)
    return category ? category.points : 0
  }

  return (
    <TableContainer>
      <Table>
        <TableHead>
          <TableRow
            sx={{
              backgroundColor:
                theme.palette.mode === 'dark'
                  ? theme.palette.grey[700]
                  : theme.palette.grey[100],
            }}
          >
            {onSelectionChange && (
              <TableCell padding="checkbox">
                <Checkbox
                  indeterminate={selectedIds.size > 0 && selectedIds.size < writeups.length}
                  checked={writeups.length > 0 && selectedIds.size === writeups.length}
                  onChange={toggleAll}
                  aria-label="Select all writeups"
                />
              </TableCell>
            )}
            <TableCell>Youth</TableCell>
            <TableCell>Offense</TableCell>
            <TableCell align="center">Points</TableCell>
            <TableCell>Incident Date</TableCell>
            <TableCell>Location</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="center">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {writeups.length === 0 ? (
            <TableRow>
              <TableCell colSpan={onSelectionChange ? 8 : 7} align="center" sx={{ py: 3 }}>
                <Typography color="textSecondary">No writeups found</Typography>
              </TableCell>
            </TableRow>
          ) : (
            writeups.map((writeup) => (
              <TableRow key={writeup.id} hover selected={selectedIds.has(writeup.id)}>
                {onSelectionChange && (
                  <TableCell padding="checkbox">
                    <Checkbox
                      checked={selectedIds.has(writeup.id)}
                      onChange={() => toggleSelect(writeup.id)}
                      aria-label={`Select writeup ${writeup.id}`}
                    />
                  </TableCell>
                )}
                <TableCell sx={{ fontWeight: 500 }}>
                  {(() => {
                    const y = youths.find((yy) => yy.id === writeup.youth_id)
                    return y ? (
                      <YouthQuickPreview youth={y}>
                        <span>{y.first_name} {y.last_name}</span>
                      </YouthQuickPreview>
                    ) : 'Unknown'
                  })()}
                </TableCell>
                <TableCell>{getOffenseName(writeup.offense_category_id)}</TableCell>
                <TableCell align="center">
                  <Chip
                    label={getOffensePoints(writeup.offense_category_id)}
                    size="small"
                    variant="outlined"
                    color={
                      getOffensePoints(writeup.offense_category_id) === 25
                        ? 'info'
                        : getOffensePoints(writeup.offense_category_id) === 100 &&
                          offenseCategories.find((c) => c.id === writeup.offense_category_id)
                            ?.category_type === 'Major Offense'
                        ? 'warning'
                        : 'error'
                    }
                  />
                </TableCell>
                <TableCell>
                  {formatDateAbsolute(writeup.incident_date)}
                </TableCell>
                <TableCell>{writeup.incident_location}</TableCell>
                <TableCell>
                  <Chip
                    label={writeup.status}
                    size="small"
                    variant="outlined"
                    color={
                      writeup.status === 'Draft'
                        ? 'default'
                        : writeup.status === 'Closed'
                        ? 'success'
                        : 'primary'
                    }
                  />
                </TableCell>
                <TableCell align="center">
                  <Button
                    size="small"
                    startIcon={<EditIcon />}
                    onClick={() => onEdit(writeup)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="small"
                    color="error"
                    startIcon={<DeleteIcon />}
                    onClick={() => onDelete(writeup.id)}
                  >
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
