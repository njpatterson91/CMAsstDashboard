import React from 'react'
import { useTabContext } from '../../context/TabContext'
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Avatar,
  Chip,
  IconButton,
  Typography,
  Collapse,
  Box,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  KeyboardArrowDown as ExpandMoreIcon,
  KeyboardArrowUp as ExpandLessIcon,
  Visibility as ViewIcon,
  ToggleOn as ToggleOnIcon,
  ToggleOff as ToggleOffIcon,
} from '@mui/icons-material'
import { getStaffName } from '../../utils/nameHelpers'
import { formatDateAbsolute } from '../../utils/dateUtils'

interface Youth {
  id: number
  first_name: string
  last_name: string
  date_of_birth?: string
  date_of_arrival?: string
  security_level?: string
  photo_path?: string
  jsw_id?: number
  case_manager_id?: number
  therapist_id?: number
  status?: number // 0 = active, 1 = dismissed
}

interface YouthTableProps {
  youth: Youth[]
  staff: Array<{ id: number; first_name: string; last_name: string }>
  jsws: Array<{ id: number; first_name: string; last_name: string }>
  expandedYouthId: number | null
  onEdit: (youthRecord: Youth) => void
  onDelete: (id: number) => void
  onToggleExpand: (id: number) => void
  onToggleStatus?: (youthRecord: Youth) => void
  renderExpandedContent?: (youthId: number) => React.ReactNode
}

export const YouthTable: React.FC<YouthTableProps> = ({
  youth,
  staff,
  jsws,
  expandedYouthId,
  onEdit,
  onDelete,
  onToggleExpand,
  onToggleStatus,
  renderExpandedContent,
}) => {
  const theme = useTheme()
  const { openTab } = useTabContext()

  const getJSWName = (jswId?: number) => getStaffName(jsws, jswId)

  const calculateAge = (dob?: string) => {
    if (!dob) return 'N/A'
    const birthDate = new Date(dob)
    const ageDiff = Date.now() - birthDate.getTime()
    const ageDate = new Date(ageDiff)
    return Math.abs(ageDate.getUTCFullYear() - 1970)
  }

  return (
    <TableContainer>
      <Table>
        <TableHead>
          <TableRow
            sx={{
              backgroundColor:
                theme.palette.mode === 'dark' ? theme.palette.grey[700] : theme.palette.grey[100],
            }}
          >
            <TableCell width={50}></TableCell>
            <TableCell>Photo</TableCell>
            <TableCell>Name</TableCell>
            <TableCell>Age</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Security Level</TableCell>
            <TableCell>Case Manager</TableCell>
            <TableCell>JSW</TableCell>
            <TableCell>Arrival Date</TableCell>
            <TableCell align="center">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {youth.length === 0 ? (
            <TableRow>
              <TableCell colSpan={10} align="center" sx={{ py: 3 }}>
                <Typography color="textSecondary">No youth records found</Typography>
              </TableCell>
            </TableRow>
          ) : (
            youth.map((youthRecord) => (
              <React.Fragment key={youthRecord.id}>
                <TableRow hover>
                  <TableCell>
                    {renderExpandedContent && (
                      <IconButton size="small" onClick={() => onToggleExpand(youthRecord.id)} aria-label="Toggle details">
                        {expandedYouthId === youthRecord.id ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                      </IconButton>
                    )}
                  </TableCell>
                  <TableCell>
                    <Avatar
                      src={youthRecord.photo_path || ''}
                      alt={`${youthRecord.first_name} ${youthRecord.last_name}`}
                      sx={{ width: 40, height: 40 }}
                    >
                      {youthRecord.first_name[0]}
                      {youthRecord.last_name[0]}
                    </Avatar>
                  </TableCell>
                  <TableCell sx={{ fontWeight: 500 }}>
                    {youthRecord.first_name} {youthRecord.last_name}
                  </TableCell>
                  <TableCell>{calculateAge(youthRecord.date_of_birth)}</TableCell>
                  <TableCell>
                    <Chip
                      label={youthRecord.status === 1 ? 'Dismissed' : 'Active'}
                      size="small"
                      color={youthRecord.status === 1 ? 'default' : 'success'}
                      onClick={onToggleStatus ? () => onToggleStatus(youthRecord) : undefined}
                      icon={youthRecord.status === 0 ? <ToggleOnIcon /> : <ToggleOffIcon />}
                      sx={{ cursor: onToggleStatus ? 'pointer' : 'default' }}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={youthRecord.security_level || 'Unknown'}
                      size="small"
                      color={
                        youthRecord.security_level === 'Hardware Secure'
                          ? 'success'
                          : youthRecord.security_level === 'Staff Secure'
                          ? 'info'
                          : 'default'
                      }
                    />
                  </TableCell>
                  <TableCell>{getStaffName(staff, youthRecord.case_manager_id)}</TableCell>
                  <TableCell>{getJSWName(youthRecord.jsw_id)}</TableCell>
                  <TableCell>
                    {formatDateAbsolute(youthRecord.date_of_arrival)}
                  </TableCell>
                  <TableCell align="center">
                    <Button
                      size="small"
                      startIcon={<ViewIcon />}
                      onClick={() => openTab({
                        id: `youth-profile-${youthRecord.id}`,
                        label: `${youthRecord.first_name} ${youthRecord.last_name}`,
                        componentKey: 'youth-profile',
                        params: { id: String(youthRecord.id) },
                      })}
                      sx={{ mr: 1 }}
                    >
                      View
                    </Button>
                    <Button
                      size="small"
                      startIcon={<EditIcon />}
                      onClick={() => onEdit(youthRecord)}
                      sx={{ mr: 1 }}
                    >
                      Edit
                    </Button>
                    <Button
                      size="small"
                      color="error"
                      startIcon={<DeleteIcon />}
                      onClick={() => onDelete(youthRecord.id)}
                    >
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
                {renderExpandedContent && expandedYouthId === youthRecord.id && (
                  <TableRow>
                    <TableCell colSpan={10} sx={{ py: 0, backgroundColor: 'action.hover' }}>
                      <Collapse in={expandedYouthId === youthRecord.id} timeout="auto" unmountOnExit>
                        <Box sx={{ py: 2 }}>{renderExpandedContent(youthRecord.id)}</Box>
                      </Collapse>
                    </TableCell>
                  </TableRow>
                )}
              </React.Fragment>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
