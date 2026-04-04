import React from 'react'
import {
  Table,
  TableContainer,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Paper,
  IconButton,
  Card,
  CardContent,
  Box,
  Typography,
  Stack,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'

export interface ColumnDef<T> {
  header: string
  /** Width override for the column (e.g. 100) */
  width?: number | string
  /** Render content for this column given a row item. */
  render: (item: T) => React.ReactNode
}

interface DataTableProps<T extends { id: number }> {
  columns: ColumnDef<T>[]
  data: T[]
  /** Show edit/delete action buttons per row */
  onEdit?: (item: T) => void
  onDelete?: (item: T) => void
  disabled?: boolean
  /** Override actions column width (default 100) */
  actionsWidth?: number
}

/**
 * Reusable themed MUI Table with consistent header styling.
 * Renders action buttons (edit/delete) automatically when handlers are provided.
 */
function DataTable<T extends { id: number }>({
  columns,
  data,
  onEdit,
  onDelete,
  disabled,
  actionsWidth = 100,
}: DataTableProps<T>) {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const showActions = onEdit || onDelete

  const headerSx = {
    backgroundColor:
      theme.palette.mode === 'dark'
        ? theme.palette.grey[800]
        : theme.palette.grey[100],
  }

  if (isMobile) {
    return (
      <Stack spacing={1.5}>
        {data.map((item) => (
          <Card key={item.id} variant="outlined">
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
              {columns.map((col, idx) => (
                <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600, mr: 1 }}>
                    {col.header}
                  </Typography>
                  <Typography variant="body2" sx={{ textAlign: 'right' }}>
                    {col.render(item)}
                  </Typography>
                </Box>
              ))}
              {showActions && (
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1, pt: 1, borderTop: 1, borderColor: 'divider' }}>
                  {onEdit && (
                    <IconButton size="small" color="primary" onClick={() => onEdit(item)} disabled={disabled} aria-label="Edit">
                      <EditIcon fontSize="small" />
                    </IconButton>
                  )}
                  {onDelete && (
                    <IconButton size="small" color="error" onClick={() => onDelete(item)} disabled={disabled} aria-label="Delete">
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  )}
                </Box>
              )}
            </CardContent>
          </Card>
        ))}
      </Stack>
    )
  }

  return (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow sx={headerSx}>
            {columns.map((col, idx) => (
              <TableCell
                key={idx}
                sx={{ fontWeight: 'bold', ...(col.width ? { width: col.width } : {}) }}
              >
                {col.header}
              </TableCell>
            ))}
            {showActions && (
              <TableCell sx={{ fontWeight: 'bold', width: actionsWidth }}>
                Actions
              </TableCell>
            )}
          </TableRow>
        </TableHead>
        <TableBody>
          {data.map((item) => (
            <TableRow key={item.id} hover>
              {columns.map((col, idx) => (
                <TableCell key={idx}>{col.render(item)}</TableCell>
              ))}
              {showActions && (
                <TableCell>
                  {onEdit && (
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => onEdit(item)}
                      disabled={disabled}
                      aria-label="Edit"
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                  )}
                  {onDelete && (
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => onDelete(item)}
                      disabled={disabled}
                      aria-label="Delete"
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  )}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

export default DataTable
