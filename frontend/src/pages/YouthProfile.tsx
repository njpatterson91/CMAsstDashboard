import React from 'react';
import { useParams } from 'react-router-dom';
import {
  Box,
  Container,
  Grid,
  Paper,
  Typography,
  Avatar,
  Chip,
  Card,
  CardContent,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  Divider,
  Button,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Tooltip,
} from '@mui/material';
import {
  Person,
  Assignment,
  Warning,
  Visibility,
  Note as NoteIcon,
  Timeline,
  Close as CloseIcon,
  Add as AddIcon,
  Home as HomeIcon,
  ExpandMore as ExpandMoreIcon,
  FileDownload as FileDownloadIcon,
} from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { apiClient, API_BASE_URL } from '../services/api';
import { useNotes } from '../hooks/queries/useNotes';
import { useCreateNote, useDeleteNote } from '../hooks/mutations/useNoteMutations';
import { NoteCard, NoteForm } from '../components/notes';
import { ConfirmDialog } from '../components/common';
import type { Note, CreateNoteData } from '../types';
import { useTheme } from '@mui/material/styles';
import { Line } from 'react-chartjs-2';
import { formatDate, formatDateTime } from '../utils/dateUtils';
import { downloadBlob } from '../utils/downloadBlob';
import type { Youth, Writeup, WriteupDetail, SIR, Visitation, RoomAssignment, PhaseRecord } from '../types';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
} from 'chart.js';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  ChartTooltip,
  Legend
);

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

interface StaffMember {
  name: string;
  phone?: string;
}

interface ProfileStaff {
  case_manager: StaffMember | null;
  therapist: StaffMember | null;
  jsw: StaffMember | null;
}

interface YouthProfileResponse {
  youth: Youth;
  staff: ProfileStaff | null;
  statistics: {
    total_writeups: number;
    total_sirs: number;
    total_visitations: number;
    total_phase_records: number;
    total_notes: number;
  };
  recent_writeups: Writeup[];
  recent_sirs: SIR[];
  recent_visitations: Visitation[];
  recent_phase_records: PhaseRecord[];
}

interface RoomHistoryAssignment extends RoomAssignment {
  bed_assignment?: string;
  notes?: string;
  end_date?: string;
}

interface RoomHistoryResponse {
  total_moves: number;
  current_assignment: RoomHistoryAssignment | null;
  history: RoomHistoryAssignment[];
}

interface YouthProfileProps {
  id?: string;
}

interface WeeklyWriteup {
  id: number;
  offense_category?: string;
  effective_points: number;
  is_dropped: boolean;
  is_reduced: boolean;
}

interface WeeklyPointsWeek {
  week_start: string;
  week_end: string;
  total_points: number;
  is_current_week: boolean;
  phase_record?: { phase: string } | null;
  writeups: WeeklyWriteup[];
}

interface WeeklyPointsResponse {
  current_week: WeeklyPointsWeek | null;
  weeks: WeeklyPointsWeek[];
}

export default function YouthProfile(props: YouthProfileProps) {
  const params = useParams<{ id: string }>();
  const youthId = props.id || params.id;
  const theme = useTheme();
  const [currentTab, setCurrentTab] = React.useState(0);
  const [selectedWriteup, setSelectedWriteup] = React.useState<WriteupDetail | null>(null);
  const [openWriteupDialog, setOpenWriteupDialog] = React.useState(false);
  const [downloadingPdf, setDownloadingPdf] = React.useState(false);
  const [openPhaseDialog, setOpenPhaseDialog] = React.useState(false);
  const [showNoteForm, setShowNoteForm] = React.useState(false);
  const [editingNote, setEditingNote] = React.useState<Note | null>(null);
  const [deleteNoteTarget, setDeleteNoteTarget] = React.useState<number | null>(null);
  const [expandedSections, setExpandedSections] = React.useState<Set<string>>(new Set(['staff', 'phase']));

  const toggleSection = (key: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  const allExpanded = expandedSections.size === 2;
  const toggleAll = () => setExpandedSections(allExpanded ? new Set() : new Set(['staff', 'phase']));

  const { data: profile, isLoading, error } = useQuery({
    queryKey: ['youthProfile', youthId],
    queryFn: async () => {
      const response = await apiClient.get<YouthProfileResponse>(`/youth/${youthId}/profile`);
      return response.data;
    },
    enabled: !!youthId,
  });

  // Fetch all phase records for the chart
  const { data: allPhaseRecords } = useQuery({
    queryKey: ['youthPhaseRecords', youthId],
    queryFn: async () => {
      const response = await apiClient.get<PhaseRecord[]>(`/youth/${youthId}/phase-records`);
      return response.data;
    },
    enabled: !!youthId,
  });

  // Fetch weekly writeup points
  const { data: weeklyPoints } = useQuery({
    queryKey: ['youthWeeklyPoints', youthId],
    queryFn: async (): Promise<WeeklyPointsResponse> => {
      const response = await apiClient.get(`/youth/${youthId}/weekly-points`);
      return response.data as WeeklyPointsResponse;
    },
    enabled: !!youthId,
  });

  // Unified notes for this youth
  const { data: youthNotes = [] } = useNotes(
    youthId ? { entity_type: 'youth', entity_id: Number(youthId) } : undefined,
  );
  const createNote = useCreateNote();
  const deleteNoteMutation = useDeleteNote();

  // Fetch room assignment history
  const { data: roomHistory, error: roomHistoryError, isLoading: roomHistoryLoading } = useQuery({
    queryKey: ['roomAssignmentHistory', youthId],
    queryFn: async () => {
      const response = await apiClient.get<RoomHistoryResponse>(`/room-assignments/youth/${youthId}/history`);
      console.log('Room history response:', response.data);
      return response.data;
    },
    enabled: !!youthId,
    retry: false,
  });

  React.useEffect(() => {
    if (roomHistoryError) {
      console.error('Error fetching room history:', roomHistoryError);
    }
  }, [roomHistoryError]);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setCurrentTab(newValue);
  };

  const handleWriteupClick = async (writeupId: number) => {
    try {
      const response = await apiClient.get(`/writeups/${writeupId}`);
      setSelectedWriteup(response.data as WriteupDetail);
      setOpenWriteupDialog(true);
    } catch (error) {
      console.error('Failed to load writeup details:', error);
    }
  };

  const handleCloseWriteupDialog = () => {
    setOpenWriteupDialog(false);
    setSelectedWriteup(null);
  };

  const handleDownloadAllWriteupPdfs = async () => {
    if (!youthId) return;
    setDownloadingPdf(true);
    try {
      const response = await apiClient.get(`/writeups/youth/${youthId}/merge-pdfs`, {
        responseType: 'blob',
      });
      const name = profile ? `${profile.youth.last_name}_${profile.youth.first_name}` : 'youth';
      downloadBlob(response.data as BlobPart, `${name}_writeups_combined.pdf`);
    } catch (err) {
      console.error('Failed to download combined writeup PDFs:', err);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePhaseChartClick = () => {
    setOpenPhaseDialog(true);
  };

  const handleClosePhaseDialog = () => {
    setOpenPhaseDialog(false);
  };

  const handleAddNote = async (data: CreateNoteData) => {
    await createNote.mutateAsync({
      ...data,
      entity_type: 'youth',
      entity_id: Number(youthId),
    });
    setShowNoteForm(false);
    setEditingNote(null);
  };

  const handleDeleteNote = async (noteId: number) => {
    setDeleteNoteTarget(noteId);
  };

  const handleConfirmDeleteNote = async () => {
    if (deleteNoteTarget === null) return;
    await deleteNoteMutation.mutateAsync(deleteNoteTarget);
    setDeleteNoteTarget(null);
  };

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error || !profile) {
    return (
      <Container>
        <Typography color="error">Failed to load youth profile</Typography>
        <Typography>Failed to load youth profile</Typography>
      </Container>
    );
  }

  const { youth, staff, statistics, recent_writeups, recent_sirs, recent_visitations, recent_phase_records } = profile;

  // Check if youth is on Red Level (from phase field)
  const isRedLevel = recent_phase_records && recent_phase_records.length > 0 && 
    recent_phase_records[0].phase && 
    recent_phase_records[0].phase.toUpperCase().includes('RED LEVEL');

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>


      {/* Youth Info Header Card */}
      <Paper sx={{ 
        p: 3, 
        mb: 3,
        border: isRedLevel ? '10px solid #d32f2f' : 'none'
      }}>
        <Grid container spacing={3} alignItems="center">
          <Grid item>
            <Avatar
              sx={{ width: 100, height: 100, bgcolor: 'primary.main', fontSize: '2rem' }}
            >
              {youth.first_name[0]}{youth.last_name[0]}
            </Avatar>
          </Grid>
          <Grid item xs>
            <Typography variant="h4" gutterBottom>
              {youth.first_name} {youth.last_name}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
              <Chip
                label={youth.security_level || 'N/A'}
                color={youth.security_level === 'Hardware Secure' ? 'success' : 'info'}
                size="small"
              />
              <Chip
                label={youth.status === 1 ? 'Dismissed' : 'Active'}
                color={youth.status === 1 ? 'default' : 'success'}
                size="small"
              />
            </Box>
            <Typography variant="body2" color="text.secondary">
              DOB: {formatDate(youth.date_of_birth)} | 
              Arrived: {formatDate(youth.date_of_arrival)}
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      {/* Statistics Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Assignment color="primary" />
                <Box>
                  <Typography variant="h4">{statistics.total_writeups}</Typography>
                  <Typography variant="body2" color="text.secondary">Writeups</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Warning color="error" />
                <Box>
                  <Typography variant="h4">{statistics.total_sirs}</Typography>
                  <Typography variant="body2" color="text.secondary">SIRs</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Visibility color="info" />
                <Box>
                  <Typography variant="h4">{statistics.total_visitations}</Typography>
                  <Typography variant="body2" color="text.secondary">Visitations</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <NoteIcon color="secondary" />
                <Box>
                  <Typography variant="h4">{statistics.total_notes}</Typography>
                  <Typography variant="body2" color="text.secondary">Notes</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Timeline color="success" />
                <Box>
                  <Typography variant="h4">{statistics.total_phase_records}</Typography>
                  <Typography variant="body2" color="text.secondary">Phase Records</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Main Content */}
      <Grid container spacing={3}>
        {/* Left Column - Staff & Info */}
        <Grid item xs={12} md={4}>
          <Button size="small" onClick={toggleAll} sx={{ mb: 1 }}>
            {allExpanded ? 'Collapse All' : 'Expand All'}
          </Button>

          {/* Staff Assignments */}
          <Accordion expanded={expandedSections.has('staff')} onChange={() => toggleSection('staff')} disableGutters sx={{ mb: 2 }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Person /> Assigned Staff
              </Typography>
            </AccordionSummary>
            <AccordionDetails>
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2" color="text.secondary">Case Manager</Typography>
              <Typography variant="body1">
                {staff?.case_manager ? staff.case_manager.name : 'Not Assigned'}
              </Typography>
            </Box>
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2" color="text.secondary">Therapist</Typography>
              <Typography variant="body1">
                {staff?.therapist ? staff.therapist.name : 'Not Assigned'}
              </Typography>
            </Box>
            <Box>
              <Typography variant="subtitle2" color="text.secondary">JSW</Typography>
              <Typography variant="body1">
                {staff?.jsw ? staff.jsw.name : 'Not Assigned'}
              </Typography>
              {staff?.jsw?.phone && (
                <Typography variant="body2" color="text.secondary">
                  Phone: {staff.jsw.phone}
                </Typography>
              )}
            </Box>
            </AccordionDetails>
          </Accordion>

          {/* Current Phase from Latest Record */}
          <Accordion expanded={expandedSections.has('phase')} onChange={() => toggleSection('phase')} disableGutters>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Timeline /> Current Phase
              </Typography>
            </AccordionSummary>
            <AccordionDetails>
            {recent_phase_records && recent_phase_records.length > 0 ? (
              <Box>
                <Typography 
                  variant="h4" 
                  sx={{ color: isRedLevel ? '#d32f2f' : 'primary.main' }}
                >
                  {recent_phase_records[0].phase || 'N/A'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Week: {new Date(recent_phase_records[0].week_start + 'T00:00:00').toLocaleDateString()} - {new Date(recent_phase_records[0].week_end + 'T00:00:00').toLocaleDateString()}
                </Typography>
                {recent_phase_records[0].date_off_red && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Date Off Red: {new Date(recent_phase_records[0].date_off_red + 'T00:00:00').toLocaleDateString()}
                  </Typography>
                )}
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Points: {recent_phase_records[0].points_received} / {recent_phase_records[0].points_possible} ({Math.round(recent_phase_records[0].percent * 100)}%)
                </Typography>
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary">No phase records available</Typography>
            )}

            {/* Current Week Writeup Points */}
            {weeklyPoints && (
              <Box sx={{ mt: 2 }}>
                <Divider sx={{ mb: 2 }} />
                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                  Writeup Points This Week ({weeklyPoints.current_week ? `${new Date(weeklyPoints.current_week.week_start + 'T00:00:00').toLocaleDateString()} - ${new Date(weeklyPoints.current_week.week_end + 'T00:00:00').toLocaleDateString()}` : 'N/A'})
                </Typography>
                <Typography
                  variant="h5"
                  sx={{ color: (weeklyPoints.current_week?.total_points ?? 0) > 0 ? 'error.main' : 'success.main', fontWeight: 600 }}
                >
                  {weeklyPoints.current_week?.total_points ?? 0} pts
                </Typography>
                {(weeklyPoints.current_week?.writeups?.length ?? 0) > 0 && (
                  <Box sx={{ mt: 1 }}>
                    {weeklyPoints.current_week!.writeups.map(( w: WeeklyWriteup) => (
                      <Typography key={w.id} variant="body2" color="text.secondary">
                        {w.offense_category || 'Unknown'}: {w.is_dropped ? (
                          <Chip label="Dropped" size="small" color="default" sx={{ ml: 0.5, height: 18, fontSize: '0.7rem' }} />
                        ) : (
                          <>{w.effective_points} pts{w.is_reduced && <Chip label="Reduced" size="small" color="warning" sx={{ ml: 0.5, height: 18, fontSize: '0.7rem' }} />}</>                        
                        )}
                      </Typography>
                    ))}
                  </Box>
                )}

                {/* Previous Weeks Dropdown */}
                {weeklyPoints.weeks?.length > 1 && (
                  <Accordion
                    disableGutters
                    elevation={0}
                    sx={{
                      mt: 2,
                      '&:before': { display: 'none' },
                      bgcolor: 'transparent',
                    }}
                  >
                    <AccordionSummary
                      expandIcon={<ExpandMoreIcon />}
                      sx={{ px: 0, minHeight: 'auto', '& .MuiAccordionSummary-content': { my: 0.5 } }}
                    >
                      <Typography variant="subtitle2" color="text.secondary">
                        Previous Weeks ({weeklyPoints.weeks.length - 1})
                      </Typography>
                    </AccordionSummary>
                    <AccordionDetails sx={{ px: 0, pt: 0 }}>
                      <TableContainer>
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell sx={{ fontWeight: 600, py: 0.5, fontSize: '0.75rem' }}>Week</TableCell>
                              <TableCell sx={{ fontWeight: 600, py: 0.5, fontSize: '0.75rem' }}>Phase</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 600, py: 0.5, fontSize: '0.75rem' }}>WU Pts</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {weeklyPoints.weeks.filter((w: WeeklyPointsWeek) => !w.is_current_week).map((week: WeeklyPointsWeek) => (
                              <Tooltip
                                key={week.week_start}
                                placement="left"
                                title={
                                  week.writeups?.length > 0
                                    ? week.writeups.map((wu: WeeklyWriteup) =>
                                        `${wu.offense_category || 'Unknown'}: ${wu.is_dropped ? 'Dropped' : `${wu.effective_points} pts${wu.is_reduced ? ' (Reduced)' : ''}`}`
                                      ).join('\n')
                                    : 'No writeups'
                                }
                              >
                                <TableRow hover sx={{ '& td': { py: 0.5, fontSize: '0.75rem' } }}>
                                  <TableCell>
                                    {new Date(week.week_start + 'T00:00:00').toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' })} - {new Date(week.week_end + 'T00:00:00').toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' })}
                                  </TableCell>
                                  <TableCell>{week.phase_record?.phase || '—'}</TableCell>
                                  <TableCell align="right" sx={{ color: week.total_points > 0 ? 'error.main' : 'text.secondary', fontWeight: week.total_points > 0 ? 600 : 400 }}>
                                    {week.total_points}
                                  </TableCell>
                                </TableRow>
                              </Tooltip>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </AccordionDetails>
                  </Accordion>
                )}
              </Box>
            )}
            </AccordionDetails>
          </Accordion>
        </Grid>

        {/* Right Column - Tabbed Data */}
        <Grid item xs={12} md={8}>
          <Paper>
            <Tabs 
              value={currentTab} 
              onChange={handleTabChange} 
              aria-label="youth data tabs"
              variant="scrollable"
              scrollButtons="auto"
              allowScrollButtonsMobile
            >
              <Tab label={`Writeups (${statistics.total_writeups})`} />
              <Tab label={`SIRs (${statistics.total_sirs})`} />
              <Tab label={`Visitations (${statistics.total_visitations})`} />
              <Tab label={`Profile Notes (${youthNotes.length})`} />
              <Tab label={`Phase Timeline (${statistics.total_phase_records})`} />
              <Tab label={`Room History (${roomHistory?.total_moves || 0})`} />
            </Tabs>

            <TabPanel value={currentTab} index={0}>
              {recent_writeups.length > 0 && (
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', px: 2, pt: 1 }}>
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={downloadingPdf ? <CircularProgress size={16} /> : <FileDownloadIcon />}
                    onClick={handleDownloadAllWriteupPdfs}
                    disabled={downloadingPdf}
                  >
                    {downloadingPdf ? 'Combining...' : 'Download All PDFs'}
                  </Button>
                </Box>
              )}
              <List>
                {recent_writeups.length === 0 ? (
                  <Typography color="text.secondary" textAlign="center">No writeups found</Typography>
                ) : (
                  recent_writeups.map((writeup: Writeup) => (
                    <React.Fragment key={writeup.id}>
                      <ListItem 
                        alignItems="flex-start"
                        sx={{ 
                          cursor: 'pointer',
                          '&:hover': {
                            backgroundColor: 'action.hover'
                          }
                        }}
                        onClick={() => handleWriteupClick(writeup.id)}
                      >
                        <ListItemText
                          primary={
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <Typography variant="subtitle1">
                                {writeup.incident_location || 'Location N/A'}
                              </Typography>
                              <Chip label={writeup.status || 'Pending'} size="small" />
                            </Box>
                          }
                          secondary={
                            <>
                              <Typography variant="body2" color="text.secondary">
                                {formatDate(writeup.incident_date)}
                              </Typography>
                              <Typography variant="body2">
                                {writeup.incident_description || 'No description'}
                              </Typography>
                            </>
                          }
                        />
                      </ListItem>
                      <Divider />
                    </React.Fragment>
                  ))
                )}
              </List>
            </TabPanel>

            <TabPanel value={currentTab} index={1}>
              <List>
                {recent_sirs.length === 0 ? (
                  <Typography color="text.secondary" textAlign="center">No SIRs found</Typography>
                ) : (
                  recent_sirs.map((sir: SIR) => (
                    <React.Fragment key={sir.id}>
                      <ListItem alignItems="flex-start">
                        <ListItemText
                          primary={
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <Typography variant="subtitle1">{sir.title}</Typography>
                              <Chip label={sir.severity || 'N/A'} size="small" color="error" />
                            </Box>
                          }
                          secondary={
                            <>
                              <Typography variant="body2" color="text.secondary">
                                {formatDate(sir.date_created)}
                              </Typography>
                              <Typography variant="body2">{sir.description}</Typography>
                            </>
                          }
                        />
                      </ListItem>
                      <Divider />
                    </React.Fragment>
                  ))
                )}
              </List>
            </TabPanel>

            <TabPanel value={currentTab} index={2}>
              <List>
                {recent_visitations.length === 0 ? (
                  <Typography color="text.secondary" textAlign="center">No visitations found</Typography>
                ) : (
                  recent_visitations.map((visit: Visitation) => (
                    <React.Fragment key={visit.id}>
                      <ListItem alignItems="flex-start">
                        <ListItemText
                          primary={
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <Typography variant="subtitle1">{visit.visitor_name}</Typography>
                              <Typography variant="caption">{visit.duration_minutes} min</Typography>
                            </Box>
                          }
                          secondary={
                            <>
                              <Typography variant="body2" color="text.secondary">
                                {formatDate(visit.visit_date)}
                              </Typography>
                              {visit.notes && <Typography variant="body2">{visit.notes}</Typography>}
                            </>
                          }
                        />
                      </ListItem>
                      <Divider />
                    </React.Fragment>
                  ))
                )}
              </List>
            </TabPanel>

            <TabPanel value={currentTab} index={3}>
              <Box>
                {/* Add Note Button */}
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => { setEditingNote(null); setShowNoteForm(true); }}
                  sx={{ mb: 2 }}
                >
                  Add Profile Note
                </Button>

                {/* Notes List */}
                {youthNotes.length === 0 ? (
                  <Typography color="text.secondary" textAlign="center">
                    No profile notes yet. Click "Add Profile Note" to create one.
                  </Typography>
                ) : (
                  <Grid container spacing={2}>
                    {youthNotes.map((note: Note) => (
                      <Grid item xs={12} key={note.id}>
                        <NoteCard
                          note={note}
                          onEdit={(n) => { setEditingNote(n); setShowNoteForm(true); }}
                          onDelete={(id) => handleDeleteNote(id)}
                        />
                      </Grid>
                    ))}
                  </Grid>
                )}

                <NoteForm
                  open={showNoteForm}
                  onClose={() => { setShowNoteForm(false); setEditingNote(null); }}
                  onSave={handleAddNote}
                  editingNote={editingNote}
                  defaultEntity={{ entity_type: 'youth', entity_id: Number(youthId) }}
                  hideEntityFields
                  saving={createNote.isPending}
                />
              </Box>
            </TabPanel>

            <TabPanel value={currentTab} index={4}>
              {!allPhaseRecords || allPhaseRecords.length === 0 ? (
                <Typography color="text.secondary" textAlign="center">No phase records found</Typography>
              ) : (
                <Box 
                  onClick={handlePhaseChartClick}
                  sx={{ 
                    cursor: 'pointer',
                    '&:hover': {
                      opacity: 0.8
                    }
                  }}
                >
                  <Line
                    data={{
                      labels: allPhaseRecords.map((r: PhaseRecord) => 
                        r.week_start ? new Date(r.week_start + 'T00:00:00').toLocaleDateString() : 'N/A'
                      ),
                      datasets: [
                        {
                          label: 'Phase Progression',
                          data: allPhaseRecords.map((r: PhaseRecord) => {
                            const phaseStr = r.phase;
                            if (!phaseStr) return null;
                            
                            // Handle RED LEVEL
                            if (phaseStr.toUpperCase().includes('RED LEVEL')) return 0;
                            
                            // Extract phase number and week number from strings like "4(2)"
                            const phaseMatch = phaseStr.match(/(\d+)(?:\((\d+)\))?/);
                            if (!phaseMatch) return null;
                            
                            const phaseNum = parseInt(phaseMatch[1], 10);
                            const weekNum = phaseMatch[2] ? parseInt(phaseMatch[2], 10) : 1;
                            
                            // Create decimal representation: phase.week
                            // Divide by 100 to handle week numbers up to 99 without overflow
                            return phaseNum + (weekNum / 100);
                          }),
                          borderColor: 'rgb(75, 192, 192)',
                          backgroundColor: 'rgba(75, 192, 192, 0.2)',
                          tension: 0.1,
                          spanGaps: true,
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: true,
                      plugins: {
                        legend: {
                          position: 'top' as const,
                        },
                        title: {
                          display: true,
                          text: 'Phase Progression Over Time',
                        },
                      },
                      scales: {
                        y: {
                          beginAtZero: false,
                          ticks: {
                            stepSize: 0.01,
                            callback: function(value: number | string) {
                              // Convert decimal back to phase notation for display
                              const numValue = typeof value === 'string' ? parseFloat(value) : value;
                              if (numValue === 0) return 'RED LEVEL';
                              const phaseNum = Math.floor(numValue);
                              const weekNum = Math.round((numValue - phaseNum) * 100);
                              return weekNum > 0 ? `${phaseNum}(${weekNum})` : `${phaseNum}`;
                            },
                          },
                          title: {
                            display: true,
                            text: 'Phase Level',
                          },
                        },
                      },
                    }}
                  />
                </Box>
              )}
            </TabPanel>

            <TabPanel value={currentTab} index={5}>
              {roomHistoryLoading ? (
                <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
                  <CircularProgress />
                </Box>
              ) : roomHistoryError ? (
                <Typography color="error" textAlign="center">
                  Error loading room assignment history: {(roomHistoryError instanceof Error ? roomHistoryError.message : 'Unknown error')}
                </Typography>
              ) : !roomHistory || (roomHistory.history && roomHistory.history.length === 0 && !roomHistory.current_assignment) ? (
                <Typography color="text.secondary" textAlign="center">No room assignment history found</Typography>
              ) : (
                <Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="h6" gutterBottom>
                      <HomeIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
                      Room Assignment History
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total moves: {roomHistory.total_moves || 0}
                    </Typography>
                  </Box>

                  {roomHistory.current_assignment && (
                    <Paper sx={{ p: 2, mb: 2, bgcolor: 'success.light', color: 'success.contrastText' }}>
                      <Typography variant="subtitle1" fontWeight="bold">Current Assignment</Typography>
                      <Typography variant="body2">
                        {roomHistory.current_assignment.dorm} - Pod {roomHistory.current_assignment.pod} - Room {roomHistory.current_assignment.room_number}
                        {roomHistory.current_assignment.bed_assignment && ` - Bed ${roomHistory.current_assignment.bed_assignment}`}
                      </Typography>
                      <Typography variant="caption">
                        Since: {formatDateTime(roomHistory.current_assignment.assignment_date)}
                      </Typography>
                      {roomHistory.current_assignment.notes && (
                        <Typography variant="body2" sx={{ mt: 1, fontStyle: 'italic' }}>
                          Note: {roomHistory.current_assignment.notes}
                        </Typography>
                      )}
                    </Paper>
                  )}

                  {roomHistory.history && roomHistory.history.length > 0 && (
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Dorm</TableCell>
                            <TableCell>Pod</TableCell>
                            <TableCell>Room</TableCell>
                            <TableCell>Bed</TableCell>
                            <TableCell>Assigned</TableCell>
                            <TableCell>Ended</TableCell>
                            <TableCell>Notes</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {roomHistory.history.map((assignment: RoomHistoryAssignment, index: number) => (
                            <TableRow key={index}>
                              <TableCell>{assignment.dorm}</TableCell>
                              <TableCell>{assignment.pod}</TableCell>
                              <TableCell>{assignment.room_number}</TableCell>
                              <TableCell>{assignment.bed_assignment || '-'}</TableCell>
                              <TableCell>
                                {formatDate(assignment.assignment_date)}
                              </TableCell>
                              <TableCell>
                                {formatDate(assignment.end_date)}
                              </TableCell>
                              <TableCell sx={{ maxWidth: 200, whiteSpace: 'pre-wrap' }}>
                                {assignment.notes || '-'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </Box>
              )}
            </TabPanel>
          </Paper>
        </Grid>
      </Grid>

      {/* Writeup Details Dialog */}
      <Dialog 
        open={openWriteupDialog} 
        onClose={handleCloseWriteupDialog} 
        maxWidth="lg" 
        fullWidth
        PaperProps={{
          sx: { height: '90vh' }
        }}
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">
              Writeup #{selectedWriteup?.id} - {youth.first_name} {youth.last_name}
            </Typography>
            <IconButton onClick={handleCloseWriteupDialog} size="small" aria-label="Close writeup dialog">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 0, height: 'calc(90vh - 120px)' }}>
          {selectedWriteup ? (
            <Grid container sx={{ height: '100%' }}>
              {/* Left Side: Writeup Details */}
              <Grid item xs={12} md={5} sx={{ p: 3, overflowY: 'auto', borderRight: '1px solid', borderColor: 'divider' }}>
                <Typography variant="h6" sx={{ mb: 2 }}>Writeup Details</Typography>
                
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" color="textSecondary">Status</Typography>
                  <Chip 
                    label={selectedWriteup.status} 
                    color={
                      selectedWriteup.status === 'Completed' ? 'success' : 
                      selectedWriteup.status === 'Draft' ? 'default' : 
                      'primary'
                    }
                    sx={{ mt: 0.5 }}
                  />
                </Box>

                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" color="textSecondary">Incident Date</Typography>
                  <Typography variant="body1">
                    {formatDate(selectedWriteup.incident_date)}
                  </Typography>
                </Box>

                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" color="textSecondary">Incident Time</Typography>
                  <Typography variant="body1">{selectedWriteup.incident_time || 'N/A'}</Typography>
                </Box>

                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" color="textSecondary">Location</Typography>
                  <Typography variant="body1">{selectedWriteup.incident_location || 'N/A'}</Typography>
                </Box>

                {selectedWriteup.incident_description && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" color="textSecondary">Description</Typography>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                      {selectedWriteup.incident_description}
                    </Typography>
                  </Box>
                )}

                {selectedWriteup.youth_statement && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" color="textSecondary">Youth Statement</Typography>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                      {selectedWriteup.youth_statement}
                    </Typography>
                  </Box>
                )}

                {selectedWriteup.resident_response && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" color="textSecondary">Resident Response</Typography>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                      {selectedWriteup.resident_response.response_type}
                    </Typography>
                  </Box>
                )}

                {selectedWriteup.board_outcome && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" color="textSecondary">Board Outcome</Typography>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                      {selectedWriteup.board_outcome.outcome_type}
                    </Typography>
                  </Box>
                )}

                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" color="textSecondary">Staff</Typography>
                  <Typography variant="body1">{selectedWriteup.issuing_staff_name || 'N/A'}</Typography>
                </Box>

                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" color="textSecondary">Created</Typography>
                  <Typography variant="body2">
                    {formatDateTime(selectedWriteup.date_created)}
                  </Typography>
                </Box>
              </Grid>

              {/* Right Side: PDF Preview */}
              <Grid item xs={12} md={7} sx={{ backgroundColor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.100' }}>
                <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', p: 2 }}>
                  <Typography variant="h6" sx={{ mb: 2 }}>PDF Preview</Typography>
                  {selectedWriteup.pdf_filename ? (
                    <Box sx={{ flexGrow: 1, minHeight: 0 }}>
                      <iframe
                        src={`${API_BASE_URL}/writeups/pdf/${selectedWriteup.id}?token=${localStorage.getItem('auth_token') || ''}#toolbar=0`}
                        style={{
                          width: '100%',
                          height: '100%',
                          border: '1px solid',
                          borderColor: theme.palette.divider,
                          borderRadius: '4px',
                        }}
                        title="Writeup PDF"
                      />
                    </Box>
                  ) : (
                    <Box sx={{ 
                      flexGrow: 1, 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      color: 'text.secondary'
                    }}>
                      <Typography>No PDF available for this writeup</Typography>
                    </Box>
                  )}
                </Box>
              </Grid>
            </Grid>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Phase Timeline Dialog */}
      <Dialog 
        open={openPhaseDialog} 
        onClose={handleClosePhaseDialog} 
        maxWidth="xl" 
        fullWidth
        PaperProps={{
          sx: { height: '85vh' }
        }}
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">
              Phase Timeline - {youth.first_name} {youth.last_name}
            </Typography>
            <IconButton onClick={handleClosePhaseDialog} size="small" aria-label="Close phase dialog">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 3, height: 'calc(85vh - 120px)', overflowY: 'auto' }}>
          {allPhaseRecords && allPhaseRecords.length > 0 ? (
            <Box>
              {/* Chart Section */}
              <Paper sx={{ p: 3, mb: 3 }}>
                <Typography variant="h6" gutterBottom>Phase Progression Chart</Typography>
                <Box sx={{ height: '300px' }}>
                  <Line
                    data={{
                      labels: allPhaseRecords.map((r: PhaseRecord) => 
                        r.week_start ? new Date(r.week_start + 'T00:00:00').toLocaleDateString() : 'N/A'
                      ),
                      datasets: [
                        {
                          label: 'Phase Progression',
                          data: allPhaseRecords.map((r: PhaseRecord) => {
                            const phaseStr = r.phase;
                            if (!phaseStr) return null;
                            
                            // Handle RED LEVEL
                            if (phaseStr.toUpperCase().includes('RED LEVEL')) return 0;
                            
                            // Extract phase number and week number from strings like "4(2)"
                            const phaseMatch = phaseStr.match(/(\d+)(?:\((\d+)\))?/);
                            if (!phaseMatch) return null;
                            
                            const phaseNum = parseInt(phaseMatch[1], 10);
                            const weekNum = phaseMatch[2] ? parseInt(phaseMatch[2], 10) : 1;
                            
                            // Create decimal representation: phase.week
                            return phaseNum + (weekNum / 100);
                          }),
                          borderColor: 'rgb(75, 192, 192)',
                          backgroundColor: 'rgba(75, 192, 192, 0.2)',
                          tension: 0.1,
                          spanGaps: true,
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: {
                          position: 'top' as const,
                        },
                        title: {
                          display: true,
                          text: 'Phase Progression Over Time',
                        },
                      },
                      scales: {
                        y: {
                          beginAtZero: false,
                          ticks: {
                            stepSize: 0.01,
                            callback: function(value: number | string) {
                              const numValue = typeof value === 'string' ? parseFloat(value) : value;
                              if (numValue === 0) return 'RED LEVEL';
                              const phaseNum = Math.floor(numValue);
                              const weekNum = Math.round((numValue - phaseNum) * 100);
                              return weekNum > 0 ? `${phaseNum}(${weekNum})` : `${phaseNum}`;
                            },
                          },
                          title: {
                            display: true,
                            text: 'Phase Level',
                          },
                        },
                      },
                    }}
                  />
                </Box>
              </Paper>

              {/* Table Section */}
              <Paper sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>Phase Records</Typography>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Week Start</TableCell>
                        <TableCell>Week End</TableCell>
                        <TableCell>Security Type</TableCell>
                        <TableCell>Phase</TableCell>
                        <TableCell>Date Off Red</TableCell>
                        <TableCell align="right">Points Received</TableCell>
                        <TableCell align="right">Points Possible</TableCell>
                        <TableCell align="right">Percent</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {allPhaseRecords.map((record: PhaseRecord, index: number) => (
                        <TableRow key={record.week_start || index}>
                          <TableCell>
                            {record.week_start ? new Date(record.week_start + 'T00:00:00').toLocaleDateString() : '-'}
                          </TableCell>
                          <TableCell>
                            {record.week_end ? new Date(record.week_end + 'T00:00:00').toLocaleDateString() : '-'}
                          </TableCell>
                          <TableCell>{record.security_type || '-'}</TableCell>
                          <TableCell>
                            <Chip 
                              label={record.phase || '-'} 
                              size="small"
                              color={record.phase && record.phase.toUpperCase().includes('RED LEVEL') ? 'error' : 'default'}
                            />
                          </TableCell>
                          <TableCell>
                            {record.date_off_red ? new Date(record.date_off_red + 'T00:00:00').toLocaleDateString() : '-'}
                          </TableCell>
                          <TableCell align="right">{record.points_received || 0}</TableCell>
                          <TableCell align="right">{record.points_possible || 0}</TableCell>
                          <TableCell align="right">
                            <Chip 
                              label={`${Math.round((record.percent || 0) * 100)}%`}
                              size="small"
                              color={record.percent >= 0.9 ? 'success' : record.percent >= 0.7 ? 'warning' : 'default'}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </Box>
          ) : (
            <Typography color="text.secondary" textAlign="center">No phase records available</Typography>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteNoteTarget !== null}
        title="Delete Note"
        message="Are you sure you want to delete this note?"
        confirmLabel="Delete"
        onConfirm={handleConfirmDeleteNote}
        onCancel={() => setDeleteNoteTarget(null)}
      />
    </Container>
  );
}
