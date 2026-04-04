import React from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  IconButton,
  Typography,
} from '@mui/material'
import { Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material'
import { useTheme } from '@mui/material/styles'
import { getYouthName } from '../../utils/nameHelpers'

interface WriteupAnalyticsTableProps {
  writeups: Array<{
    id: number
    youth_id: number
    offense_category_id?: number
    incident_date?: string
    incident_location?: string
    status: string
  }>
  youths: Array<{ id: number; first_name: string; last_name: string }>
  offenseCategories: Array<{ id: number; category_name: string }>
  page: number
  rowsPerPage: number
  onPageChange: (newPage: number) => void
  onRowsPerPageChange: (rowsPerPage: number) => void
  onEdit: (id: number) => void
  onDelete: (id: number) => void
}

export const WriteupAnalyticsTable: React.FC<WriteupAnalyticsTableProps> = ({
  writeups,
  youths,
  offenseCategories,
  page,
  rowsPerPage,
  onPageChange,
  onRowsPerPageChange,
  onEdit,
  onDelete,
}) => {
  const theme = useTheme()

  const getOffenseName = (categoryId: number | undefined) => {
    if (!categoryId) return 'Unknown'
    const category = offenseCategories.find((c) => c.id === categoryId)
    return category ? category.category_name : 'Unknown'
  }

  const paginatedWriteups = writeups.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)

  return (
    <>
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow
              sx={{
                backgroundColor:
                  theme.palette.mode === 'dark' ? theme.palette.grey[700] : theme.palette.grey[100],
              }}
            >
              <TableCell>Youth</TableCell>
              <TableCell>Offense</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Location</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="center">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedWriteups.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                  <Typography color="textSecondary">No writeups found</Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginatedWriteups.map((writeup) => (
                <TableRow key={writeup.id} hover>
                  <TableCell sx={{ fontWeight: 500 }}>{getYouthName(youths, writeup.youth_id, 'Unknown')}</TableCell>
                  <TableCell>{getOffenseName(writeup.offense_category_id)}</TableCell>
                  <TableCell>{writeup.incident_date ? new Date(writeup.incident_date).toLocaleDateString() : '-'}</TableCell>
                  <TableCell>{writeup.incident_location || 'N/A'}</TableCell>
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
                    <IconButton size="small" onClick={() => onEdit(writeup.id)} color="primary" aria-label="Edit writeup">
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" onClick={() => onDelete(writeup.id)} color="error" aria-label="Delete writeup">
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={writeups.length}
        page={page}
        onPageChange={(_, newPage) => onPageChange(newPage)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(e) => onRowsPerPageChange(parseInt(e.target.value, 10))}
        rowsPerPageOptions={[10, 25, 50, 100]}
      />
    </>
  )
}
