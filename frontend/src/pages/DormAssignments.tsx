import { useState, useEffect } from 'react'
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Grid,
  Paper,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
  Alert,
  TextField,
  useTheme,
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import ClearIcon from '@mui/icons-material/Clear'
import FileDownloadIcon from '@mui/icons-material/FileDownload'
import { apiClient } from '../services/api'
import { getErrorMessage } from '../utils/errorHandler'
import { generateDormAssignmentsPDF } from '../utils/pdfGenerator'

interface Youth {
  id: number
  first_name: string
  last_name: string
}

interface Room {
  id?: number
  number: number
  pod: number
  occupant_id?: number
}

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
  const [rooms, setRooms] = useState<Room[]>([])
  const [youth, setYouth] = useState<Youth[]>([])
  const [assignments, setAssignments] = useState<RoomAssignment[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [assignDialog, setAssignDialog] = useState(false)
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null)
  const [selectedYouthId, setSelectedYouthId] = useState('')
  const [youthSearchQuery, setYouthSearchQuery] = useState('')

  const dorms = ['Alpha', 'Bravo', 'Charlie', 'Delta']
  const podsPerDorm = {
    Alpha: [1, 2, 3, 4],
    Bravo: [1, 2, 3, 4],
    Charlie: [1, 2],
    Delta: [1, 2],
  }

  // Fetch youth and assignments on mount
  useEffect(() => {
    fetchYouth()
    fetchAssignments()
  }, [])

  // Update rooms when dorm or pod changes
  useEffect(() => {
    generateRoomLayout()
  }, [selectedDorm, selectedPod, assignments])

  const fetchYouth = async () => {
    try {
      const response = await apiClient.listYouth()
      setYouth(response.data)
    } catch (error) {
      console.error('Failed to fetch youth')
    }
  }

  const fetchAssignments = async () => {
    setLoading(true)
    try {
      const response = await apiClient.listRoomAssignments()
      setAssignments(response.data)
    } catch (error: any) {
      setError('Failed to fetch room assignments')
    } finally {
      setLoading(false)
    }
  }

  const generateRoomLayout = () => {
    const generatedRooms: Room[] = []

    if (selectedDorm === 'Charlie' || selectedDorm === 'Delta') {
      // Charlie and Delta have 12 rooms per pod
      for (let i = 1; i <= 12; i++) {
        generatedRooms.push({ number: i, pod: selectedPod })
      }
    } else {
      // Alpha and Bravo have 12 rooms per pod
      for (let i = 1; i <= 12; i++) {
        generatedRooms.push({ number: i, pod: selectedPod })
      }
    }

    // Add occupant info from assignments
    generatedRooms.forEach((room) => {
      const assignment = assignments.find(
        (a) => a.dorm === selectedDorm && a.pod === selectedPod && a.room_number === room.number
      )
      room.occupant_id = assignment?.youth_id
    })

    setRooms(generatedRooms)
  }

  const getOccupantName = (youthId?: number) => {
    if (!youthId) return null
    const youthRecord = youth.find((y) => y.id === youthId)
    return youthRecord ? `${youthRecord.first_name} ${youthRecord.last_name}` : 'Unknown'
  }

  const getAvailableYouth = () => {
    const assignedIds = assignments.map((a) => a.youth_id)
    return youth.filter((y) => !assignedIds.includes(y.id))
  }

  const handleAssignClick = (room: Room) => {
    setSelectedRoom(room)
    setSelectedYouthId('')
    setYouthSearchQuery('')
    setAssignDialog(true)
  }

  const handleSaveAssignment = async () => {
    if (!selectedRoom || !selectedYouthId) {
      setError('Please select a youth')
      return
    }

    setLoading(true)
    try {
      await apiClient.createRoomAssignment({
        youth_id: parseInt(selectedYouthId),
        dorm: selectedDorm,
        pod: selectedPod,
        room_number: selectedRoom.number,
      })
      setAssignDialog(false)
      fetchAssignments()
    } catch (error: any) {
      setError(getErrorMessage(error, 'Failed to assign room'))
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveIfExists = (youthId: number | null | undefined) => {
    if (youthId && typeof youthId === 'number') {
      handleRemoveAssignment(youthId)
    }
  }

  const handleRemoveAssignment = async (youthId: number) => {
    const assignment = assignments.find((a) => a.youth_id === youthId)
    if (!assignment) return

    if (!window.confirm('Remove this youth from their room?')) return

    setLoading(true)
    try {
      await apiClient.deleteRoomAssignment(assignment.id)
      fetchAssignments()
    } catch (error: any) {
      setError('Failed to remove assignment')
    } finally {
      setLoading(false)
    }
  }

  const handleExportPDF = async () => {
    try {
      await generateDormAssignmentsPDF(assignments, youth)
    } catch (error: any) {
      setError(getErrorMessage(error, 'Failed to generate PDF'))
    }
  }

  const getRoomGrid = () => {
    const isPodOdd = selectedPod % 2 === 1

    if (isPodOdd) {
      // Odd pods: L-shaped layout with 10 vertical on left, 3 horizontal on top
      return (
        <Box>
          <Box sx={{ display: 'flex', gap: 4, alignItems: 'flex-start' }}>
            {/* Left vertical column - Rooms 10-1 (top to bottom) */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {rooms
                .filter((r) => r.number >= 1 && r.number <= 10)
                .reverse()
                .map((room) => (
                  <Box key={room.number} sx={{ width: 140 }}>
                    <RoomCard
                      room={room}
                      occupantName={getOccupantName(room.occupant_id)}
                      onAssign={() => handleAssignClick(room)}
                      onRemove={() => handleRemoveIfExists(room.occupant_id)}
                      disabled={loading}
                    />
                  </Box>
                ))}
            </Box>

            {/* Back wall horizontal row - Rooms 11-12 at the top */}
            <Box>
              <Box sx={{ display: 'flex', gap: 1.5 }}>
                {rooms
                  .filter((r) => r.number >= 11)
                  .map((room) => (
                    <Box key={room.number} sx={{ width: 140 }}>
                      <RoomCard
                        room={room}
                        occupantName={getOccupantName(room.occupant_id)}
                        onAssign={() => handleAssignClick(room)}
                        onRemove={() => handleRemoveIfExists(room.occupant_id)}
                        disabled={loading}
                      />
                    </Box>
                  ))}
              </Box>
            </Box>
          </Box>
        </Box>
      )
    } else {
      // Even pods: Mirrored L-layout with 10 vertical on right, 3 horizontal on top
      return (
        <Box>
          <Box sx={{ display: 'flex', gap: 4, alignItems: 'flex-start', flexDirection: 'row-reverse' }}>
            {/* Right vertical column - Rooms 10-1 (top to bottom) */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {rooms
                .filter((r) => r.number >= 1 && r.number <= 10)
                .reverse()
                .map((room) => (
                  <Box key={room.number} sx={{ width: 140 }}>
                    <RoomCard
                      room={room}
                      occupantName={getOccupantName(room.occupant_id)}
                      onAssign={() => handleAssignClick(room)}
                      onRemove={() => handleRemoveIfExists(room.occupant_id)}
                      disabled={loading}
                    />
                  </Box>
                ))}
            </Box>

            {/* Back wall horizontal row - Rooms 11-12 at the top */}
            <Box>
              <Box sx={{ display: 'flex', gap: 1.5 }}>
                {rooms
                  .filter((r) => r.number >= 11)
                  .map((room) => (
                    <Box key={room.number} sx={{ width: 140 }}>
                      <RoomCard
                        room={room}
                        occupantName={getOccupantName(room.occupant_id)}
                        onAssign={() => handleAssignClick(room)}
                        onRemove={() => handleRemoveIfExists(room.occupant_id)}
                        disabled={loading}
                      />
                    </Box>
                  ))}
              </Box>
            </Box>
          </Box>
        </Box>
      )
    }
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ mb: 4, fontWeight: 600 }}>
        Dorm Room Assignments
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Dorm and Pod Selection */}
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
      </Grid>

      {/* Rooms Grid */}
      {loading && !assignDialog ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Paper sx={{ p: 3 }}>{getRoomGrid()}</Paper>
      )}

      {/* Assignment Dialog */}
      <Dialog open={assignDialog} onClose={() => setAssignDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Assign Youth to Room {selectedRoom?.number} (Pod {selectedRoom?.pod})
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {selectedRoom?.occupant_id ? (
            <Alert severity="info">This room is currently occupied by {getOccupantName(selectedRoom.occupant_id)}</Alert>
          ) : (
            <>
              <Typography variant="subtitle2" sx={{ mb: 2 }}>
                Available Youth
              </Typography>
              <TextField
                fullWidth
                placeholder="Search youth by name..."
                size="small"
                value={youthSearchQuery}
                onChange={(e) => setYouthSearchQuery(e.target.value)}
                sx={{ mb: 2 }}
              />
              <List sx={{ maxHeight: 300, overflow: 'auto' }}>
                {(() => {
                  const availableYouth = getAvailableYouth()
                  const filteredYouth = availableYouth.filter((y) => {
                    if (!youthSearchQuery) return true
                    const label = `${y.first_name} ${y.last_name}`.toLowerCase()
                    const query = youthSearchQuery.toLowerCase()
                    // Fuzzy search: check if all characters appear in order
                    let queryIndex = 0
                    for (let i = 0; i < label.length && queryIndex < query.length; i++) {
                      if (label[i] === query[queryIndex]) {
                        queryIndex++
                      }
                    }
                    return queryIndex === query.length
                  })
                  
                  return filteredYouth.length > 0 ? (
                    filteredYouth.map((y) => (
                      <ListItem
                        key={y.id}
                        button
                        selected={selectedYouthId === y.id.toString()}
                        onClick={() => setSelectedYouthId(y.id.toString())}
                      >
                        <ListItemText
                          primary={`${y.first_name} ${y.last_name}`}
                          secondary={`ID: ${y.id}`}
                        />
                      </ListItem>
                    ))
                  ) : (
                    <Box sx={{ p: 2, textAlign: 'center' }}>
                      <Typography color="textSecondary">
                        {youthSearchQuery ? 'No matching youth found' : 'No unassigned youth available'}
                      </Typography>
                    </Box>
                  )
                })()}
              </List>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignDialog(false)}>Cancel</Button>
          {!selectedRoom?.occupant_id && (
            <Button onClick={handleSaveAssignment} variant="contained" disabled={loading}>
              Assign
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Container>
  )
}

// Room Card Component
const RoomCard = ({
  room,
  occupantName,
  onAssign,
  onRemove,
  disabled,
}: {
  room: Room
  occupantName?: string | null
  onAssign: () => void
  onRemove: () => void
  disabled: boolean
}) => {
  const theme = useTheme()
  
  return (
    <Card
      sx={{
        backgroundColor: occupantName ? theme.palette.mode === 'dark' ? theme.palette.success.dark : theme.palette.success.light : theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[100],
        cursor: 'pointer',
        transition: 'all 0.2s',
        '&:hover': {
          boxShadow: 2,
          transform: 'translateY(-2px)',
        },
      }}
    >
      <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
          {room.number}
        </Typography>
        {occupantName ? (
          <>
            <Chip label={occupantName} size="small" color="success" sx={{ mb: 1, fontSize: '0.75rem' }} />
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              <Button
                size="small"
                variant="outlined"
                startIcon={<ClearIcon />}
                onClick={onRemove}
                disabled={disabled}
                fullWidth
              >
                Remove
              </Button>
            </Box>
          </>
        ) : (
          <Button
            size="small"
            variant="contained"
            startIcon={<EditIcon />}
            onClick={onAssign}
            disabled={disabled}
            fullWidth
          >
            Assign
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

export default DormAssignments
