import React, { useState, useMemo, useRef } from 'react'
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Paper,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  CircularProgress,
  Alert,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Autocomplete,
  IconButton,
  Tooltip,
} from '@mui/material'
import ClearIcon from '@mui/icons-material/Clear'
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep'
import FileDownloadIcon from '@mui/icons-material/FileDownload'
import SearchIcon from '@mui/icons-material/Search'
import { apiClient } from '../services/api'
import { getErrorMessage } from '../utils/errorHandler'
import { getYouthName } from '../utils/nameHelpers'
import { ConfirmDialog } from '../components/common'
import { generateDormAssignmentsPDF } from '../utils/pdfGenerator'
import { useYouth } from '../hooks/queries/useYouth'
import { useRoomAssignments } from '../hooks/queries/useRoomAssignments'

interface RoomAssignment {
  id: number
  youth_id: number
  dorm: string
  pod: number
  room_number: number
}

const DormAssignments = () => {
  const [selectedDorm, setSelectedDorm] = useState('Alpha')
  const [selectedPod, setSelectedPod] = useState(1)
  const [assignments, setAssignments] = useState<RoomAssignment[]>([])
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [savingRooms, setSavingRooms] = useState<Set<number>>(new Set())
  const [removeTarget, setRemoveTarget] = useState<number | null>(null)
  const [clearAllOpen, setClearAllOpen] = useState(false)
  const [highlightedRoom, setHighlightedRoom] = useState<number | null>(null)
  const highlightedRowRef = useRef<HTMLTableRowElement | null>(null)

  // React Query hooks
  const { data: youth = [] } = useYouth()
  const { data: roomAssignments = [], isLoading: loading } = useRoomAssignments()

  // Sync query data to local state for optimistic updates
  // Only update when query data changes and no saves are in progress
  React.useEffect(() => {
    if (savingRooms.size === 0) {
      setAssignments(roomAssignments)
    }
  }, [roomAssignments])

  const dorms = ['Alpha', 'Bravo', 'Charlie', 'Delta']
  const podsPerDorm = {
    Alpha: [1, 2, 3, 4],
    Bravo: [1, 2, 3, 4],
    Charlie: [1, 2],
    Delta: [1, 2],
  }

  // Get assignment for a specific room
  const getAssignmentForRoom = (roomNumber: number) => {
    return assignments.find(
      (a) => a.dorm === selectedDorm && a.pod === selectedPod && a.room_number === roomNumber
    )
  }

  // Get youth IDs that are already assigned to other rooms
  const getAssignedYouthIds = () => {
    return new Set(
      assignments
        .filter((a) => !(a.dorm === selectedDorm && a.pod === selectedPod))
        .map((a) => a.youth_id)
    )
  }

  // Get available youth for dropdown (not assigned to rooms in other dorms/pods)
  const getAvailableYouth = (currentRoomNumber: number) => {
    const assignedIds = getAssignedYouthIds()
    const currentAssignment = getAssignmentForRoom(currentRoomNumber)
    
    return youth.filter((y) => {
      // Include current occupant
      if (currentAssignment && y.id === currentAssignment.youth_id) {
        return true
      }
      // Exclude already assigned youth
      return !assignedIds.has(y.id)
    })
  }

  // Handle youth assignment to a room
  const handleAssignYouth = async (roomNumber: number, youthId: number | null) => {
    if (!youthId) return

    // Optimistically update the UI immediately
    const existingAssignment = getAssignmentForRoom(roomNumber)
    const tempId = Date.now() // Temporary ID for optimistic update
    const newAssignment: RoomAssignment = {
      id: tempId,
      youth_id: youthId,
      dorm: selectedDorm,
      pod: selectedPod,
      room_number: roomNumber,
    }

    // Remove old assignment if room was occupied
    let updatedAssignments = existingAssignment
      ? assignments.filter(a => a.id !== existingAssignment.id)
      : assignments

    // Add new assignment
    updatedAssignments = [...updatedAssignments, newAssignment]
    setAssignments(updatedAssignments)

    setSavingRooms(prev => new Set(prev).add(roomNumber))
    try {
      const response = await apiClient.createRoomAssignment({
        youth_id: youthId,
        dorm: selectedDorm,
        pod: selectedPod,
        room_number: roomNumber,
      })
      
      // Replace temp assignment with the real one from server
      setAssignments(prev => 
        prev.map(a => a.id === tempId ? response.data : a)
      )
    } catch (error: unknown) {
      setError(getErrorMessage(error, 'Failed to assign room'))
      // Revert optimistic update on error
      setAssignments(assignments)
    } finally {
      setSavingRooms(prev => {
        const newSet = new Set(prev)
        newSet.delete(roomNumber)
        return newSet
      })
    }
  }

  // Handle removing youth from room
  const handleRemoveAssignment = async (roomNumber: number) => {
    const assignment = getAssignmentForRoom(roomNumber)
    if (!assignment) return
    setRemoveTarget(roomNumber)
  }

  const handleConfirmRemove = async () => {
    if (removeTarget === null) return
    const assignment = getAssignmentForRoom(removeTarget)
    if (!assignment) { setRemoveTarget(null); return }

    // Optimistically remove from UI
    const previousAssignments = assignments
    setAssignments(prev => prev.filter(a => a.id !== assignment.id))
    setRemoveTarget(null)

    setSavingRooms(prev => new Set(prev).add(removeTarget))
    try {
      await apiClient.deleteRoomAssignment(assignment.id)
    } catch (error: unknown) {
      setError('Failed to remove assignment')
      // Revert optimistic update on error
      setAssignments(previousAssignments)
    } finally {
      setSavingRooms(prev => {
        const newSet = new Set(prev)
        newSet.delete(removeTarget)
        return newSet
      })
    }
  }

  // Generate list of rooms 1-12
  const rooms = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => i + 1)
  }, [])

  // Dorm capacity: count occupied rooms per dorm and total capacity
  const dormCapacity = useMemo(() => {
    const capacity: Record<string, { occupied: number; total: number }> = {}
    for (const dorm of dorms) {
      const pods = podsPerDorm[dorm as keyof typeof podsPerDorm] || []
      const total = pods.length * 12 // 12 rooms per pod
      const occupied = assignments.filter((a) => a.dorm === dorm).length
      capacity[dorm] = { occupied, total }
    }
    return capacity
  }, [assignments])

  // Build a searchable list of assigned youth with their dorm/pod/room
  const assignedYouthOptions = useMemo(() => {
    return assignments.map((a) => {
      const y = youth.find((y) => y.id === a.youth_id)
      return {
        assignment: a,
        label: y ? `${y.last_name}, ${y.first_name}` : 'Unknown',
        detail: `${a.dorm} Pod ${a.pod} Room ${a.room_number}`,
      }
    }).sort((a, b) => a.label.localeCompare(b.label))
  }, [assignments, youth])

  const handleGlobalSearch = (_: React.SyntheticEvent, option: typeof assignedYouthOptions[0] | null) => {
    if (!option) return
    const a = option.assignment
    setSelectedDorm(a.dorm)
    setSelectedPod(a.pod)
    setSearchQuery('')
    setHighlightedRoom(a.room_number)
    // Scroll after React re-renders with the new dorm/pod
    setTimeout(() => {
      highlightedRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 100)
    // Clear highlight after a few seconds
    setTimeout(() => setHighlightedRoom(null), 4000)
  }

  const handleClearAll = async () => {
    const previousAssignments = assignments
    setAssignments([])
    setClearAllOpen(false)
    try {
      await apiClient.clearAllRoomAssignments()
    } catch (error: unknown) {
      setError(getErrorMessage(error, 'Failed to clear assignments'))
      setAssignments(previousAssignments)
    }
  }

  const handleExportPDF = async () => {
    try {
      await generateDormAssignmentsPDF(assignments, youth)
    } catch (error: unknown) {
      setError(getErrorMessage(error, 'Failed to generate PDF'))
    }
  }

  return (
    <>
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ mb: 4, fontWeight: 600 }}>
        Dorm Room Assignments
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Controls */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <FormControl fullWidth>
            <InputLabel>Dorm</InputLabel>
            <Select
              value={selectedDorm}
              label="Dorm"
              onChange={(e) => {
                setSelectedDorm(e.target.value)
                setSelectedPod((podsPerDorm[e.target.value as keyof typeof podsPerDorm])[0])
              }}
            >
              {dorms.map((dorm) => (
                <MenuItem key={dorm} value={dorm}>
                  {dorm}
                  <Typography
                    component="span"
                    variant="caption"
                    sx={{ ml: 1, color: 'text.secondary' }}
                  >
                    ({dormCapacity[dorm]?.occupied ?? 0}/{dormCapacity[dorm]?.total ?? 0})
                  </Typography>
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <FormControl fullWidth>
            <InputLabel>Pod</InputLabel>
            <Select
              value={selectedPod}
              label="Pod"
              onChange={(e) => setSelectedPod(e.target.value as number)}
            >
              {(podsPerDorm[selectedDorm as keyof typeof podsPerDorm] || []).map((pod) => (
                <MenuItem key={pod} value={pod}>
                  Pod {pod}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Autocomplete
            options={assignedYouthOptions}
            getOptionLabel={(option) => option.label}
            renderOption={(props, option) => (
              <li {...props} key={`${option.assignment.id}`}>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>{option.label}</Typography>
                  <Typography variant="caption" color="text.secondary">{option.detail}</Typography>
                </Box>
              </li>
            )}
            onChange={handleGlobalSearch}
            inputValue={searchQuery}
            onInputChange={(_, val) => setSearchQuery(val)}
            filterOptions={(options, state) => {
              const q = state.inputValue.toLowerCase()
              if (!q) return []
              return options.filter((o) => o.label.toLowerCase().includes(q))
            }}
            blurOnSelect
            clearOnBlur
            openOnFocus={false}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="Find youth across all dorms..."
                size="small"
                InputProps={{
                  ...params.InputProps,
                  startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                }}
              />
            )}
            noOptionsText={searchQuery ? 'No assigned youth found' : 'Type a name to search...'}
          />
        </Grid>
        <Grid item xs={6} sm={3} md={1.5}>
          <Button
            fullWidth
            variant="contained"
            color="success"
            startIcon={<FileDownloadIcon />}
            onClick={handleExportPDF}
          >
            Export PDF
          </Button>
        </Grid>
        <Grid item xs={6} sm={3} md={1.5}>
          <Button
            fullWidth
            variant="outlined"
            color="error"
            startIcon={<DeleteSweepIcon />}
            onClick={() => setClearAllOpen(true)}
            disabled={assignments.length === 0}
          >
            Clear All
          </Button>
        </Grid>
      </Grid>

      {/* Rooms Table */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell width="15%"><strong>Room</strong></TableCell>
                <TableCell width="60%"><strong>Assigned Youth</strong></TableCell>
                <TableCell width="10%" align="center"><strong>Action</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rooms.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">
                      No rooms found
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                rooms.map((roomNumber) => {
                  const assignment = getAssignmentForRoom(roomNumber)
                  const availableYouth = getAvailableYouth(roomNumber)
                  const isSaving = savingRooms.has(roomNumber)
                  const currentYouth = assignment 
                    ? youth.find(y => y.id === assignment.youth_id) 
                    : null
                  const isHighlighted = highlightedRoom === roomNumber

                  return (
                    <TableRow
                      key={roomNumber}
                      hover
                      ref={isHighlighted ? highlightedRowRef : undefined}
                      sx={isHighlighted ? {
                        bgcolor: 'warning.light',
                        transition: 'background-color 0.3s',
                        '& td': { fontWeight: 600 },
                      } : undefined}
                    >
                      <TableCell>
                        <Typography variant="h6" fontWeight="bold">
                          {roomNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Autocomplete
                          value={currentYouth}
                          options={availableYouth}
                          getOptionLabel={(option) => `${option.first_name} ${option.last_name}`}
                          onChange={(_, newValue) => {
                            if (newValue) {
                              handleAssignYouth(roomNumber, newValue.id)
                            }
                          }}
                          disabled={isSaving}
                          disableClearable={!!currentYouth}
                          openOnFocus
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              placeholder="Select youth to assign..."
                              size="small"
                            />
                          )}
                          isOptionEqualToValue={(option, value) => option.id === value?.id}
                        />
                      </TableCell>
                      <TableCell align="center">
                        {assignment ? (
                          <Tooltip title="Remove youth from room">
                            <span>
                              <IconButton
                                color="error"
                                onClick={() => handleRemoveAssignment(roomNumber)}
                                disabled={isSaving}
                                size="small"
                                aria-label="Remove youth from room"
                              >
                                {isSaving ? <CircularProgress size={20} /> : <ClearIcon />}
                              </IconButton>
                            </span>
                          </Tooltip>
                        ) : (
                          <Typography variant="caption" color="text.secondary">
                            Empty
                          </Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Container>

    <ConfirmDialog
      open={removeTarget !== null}
      title="Remove Assignment"
      message={removeTarget !== null ? `Remove ${getYouthName(youth, getAssignmentForRoom(removeTarget)?.youth_id ?? 0)} from Room ${removeTarget}?` : ''}
      confirmLabel="Remove"
      onConfirm={handleConfirmRemove}
      onCancel={() => setRemoveTarget(null)}
    />

    <ConfirmDialog
      open={clearAllOpen}
      title="Clear All Assignments"
      message={`This will remove all ${assignments.length} room assignments across every dorm. Are you sure?`}
      confirmLabel="Clear All"
      onConfirm={handleClearAll}
      onCancel={() => setClearAllOpen(false)}
    />
    </>
  )
}

export default DormAssignments
