import { useMemo } from 'react'
import {
  Box,
  Container,
  Typography,
  Button,
  TextField,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import { apiClient } from '../services/api'
import type { SIR, CreateSIRData } from '../types'
import {
  StatusAlerts,
  TableSkeleton,
  EmptyState,
  DataTable,
  FormDialog,
  ConfirmDialog,
  PageToolbar,
} from '../components/common'
import type { ColumnDef } from '../components/common'
import { useCrudResource } from '../hooks/useCrudResource'
import { useYouth } from '../hooks/queries/useYouth'
import { getYouthName } from '../utils/nameHelpers'
import { getSeverityMapping, getStatusMapping } from '../utils/chipColors'

interface SirForm {
  youth_id: string
  title: string
  description: string
  severity: string
  status: string
}

const EMPTY_FORM: SirForm = { youth_id: '', title: '', description: '', severity: 'Medium', status: 'Open' }

const toApiData = (f: SirForm): CreateSIRData => ({
  youth_id: parseInt(f.youth_id),
  title: f.title,
  description: f.description || undefined,
  severity: f.severity,
  status: f.status,
})

const SIRs = () => {
  const crud = useCrudResource<SIR, SirForm>({
    queryKey: ['sirs'],
    listFn: () => apiClient.listSIRs().then(r => r.data),
    createFn: (d) => apiClient.createSIR(toApiData(d)).then(r => r.data),
    updateFn: (id, d) => apiClient.updateSIR(id, toApiData(d as SirForm)).then(r => r.data),
    deleteFn: (id) => apiClient.deleteSIR(id),
    entityLabel: 'SIR',
  })
  const { data: youth = [] } = useYouth()

  const columns = useMemo<ColumnDef<SIR>[]>(() => [
    { header: 'Youth', render: (s) => getYouthName(youth, s.youth_id) },
    { header: 'Title', render: (s) => s.title },
    {
      header: 'Severity',
      render: (s) => { const m = getSeverityMapping(s.severity); return <Chip label={s.severity || 'N/A'} color={m.color} icon={m.icon} size="small" variant="outlined" />; },
    },
    {
      header: 'Status',
      render: (s) => { const m = getStatusMapping(s.status); return <Chip label={s.status} color={m.color} icon={m.icon} size="small" variant="outlined" />; },
    },
  ], [youth])

  const handleEditClick = (sir: SIR) => {
    crud.openEdit(sir.id, {
      youth_id: sir.youth_id.toString(),
      title: sir.title,
      description: sir.description || '',
      severity: sir.severity || 'Medium',
      status: sir.status,
    })
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ mb: 3 }}>Significant Incident Reports (SIRs)</Typography>

        <StatusAlerts error={crud.error} onClearError={() => crud.setError('')} />

        <PageToolbar
          title="Incident Reports"
          actions={
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => crud.openAdd(EMPTY_FORM)} disabled={crud.loading}>
              Create SIR
            </Button>
          }
        />

        {crud.loading && crud.items.length === 0 && <TableSkeleton rows={5} columns={4} />}

        {!crud.loading && crud.items.length === 0 ? (
          <EmptyState message="No incident reports yet." />
        ) : (
          <DataTable columns={columns} data={crud.items} onEdit={handleEditClick} onDelete={(s) => crud.requestDelete(s.id)} disabled={crud.loading} />
        )}
      </Box>

      <FormDialog
        open={crud.dialogOpen}
        title={crud.editingId ? 'Edit SIR' : 'Create SIR'}
        onClose={crud.closeDialog}
        onSave={() => crud.save(() => {
          if (!crud.formData.youth_id || !crud.formData.title) return 'Youth and title are required'
          return null
        })}
        loading={crud.loading}
        saveLabel={crud.editingId ? 'Update' : 'Create'}
      >
        <FormControl fullWidth margin="normal">
          <InputLabel>Youth</InputLabel>
          <Select value={crud.formData.youth_id} label="Youth" onChange={(e) => crud.setFormData((f) => ({ ...f, youth_id: e.target.value as string }))} required>
            {youth.map((y) => (
              <MenuItem key={y.id} value={y.id}>{y.first_name} {y.last_name}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField fullWidth label="Title" value={crud.formData.title}
          onChange={(e) => crud.setFormData((f) => ({ ...f, title: e.target.value }))} margin="normal" required />
        <TextField fullWidth label="Description" value={crud.formData.description}
          onChange={(e) => crud.setFormData((f) => ({ ...f, description: e.target.value }))} margin="normal" multiline rows={3} />
        <FormControl fullWidth margin="normal">
          <InputLabel>Severity</InputLabel>
          <Select value={crud.formData.severity} label="Severity" onChange={(e) => crud.setFormData((f) => ({ ...f, severity: e.target.value as string }))}>
            <MenuItem value="Low">Low</MenuItem>
            <MenuItem value="Medium">Medium</MenuItem>
            <MenuItem value="High">High</MenuItem>
          </Select>
        </FormControl>
        <FormControl fullWidth margin="normal">
          <InputLabel>Status</InputLabel>
          <Select value={crud.formData.status} label="Status" onChange={(e) => crud.setFormData((f) => ({ ...f, status: e.target.value as string }))}>
            <MenuItem value="Open">Open</MenuItem>
            <MenuItem value="In Progress">In Progress</MenuItem>
            <MenuItem value="Closed">Closed</MenuItem>
          </Select>
        </FormControl>
      </FormDialog>

      <ConfirmDialog
        open={crud.deleteConfirmOpen}
        title="Confirm Delete"
        message="Are you sure you want to delete this SIR?"
        onConfirm={crud.confirmDelete}
        onCancel={crud.cancelDelete}
      />
    </Container>
  )
}

export default SIRs
