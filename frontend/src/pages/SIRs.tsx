import { useEffect, useMemo, useState } from 'react'
import {
  Autocomplete,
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
import type { SIR, CreateSIRData, OffenseCategory } from '../types'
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
import { getStatusMapping } from '../utils/chipColors'

interface SirForm {
  youth_id: string
  offense_category_id: string
  title: string
  description: string
  status: string
}

const EMPTY_FORM: SirForm = { youth_id: '', offense_category_id: '', title: '', description: '', status: 'Open' }

const toApiData = (f: SirForm): CreateSIRData => ({
  youth_id: parseInt(f.youth_id),
  offense_category_id: parseInt(f.offense_category_id),
  title: f.title || undefined,
  description: f.description || undefined,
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
  const [sirCategories, setSirCategories] = useState<OffenseCategory[]>([])

  useEffect(() => {
    apiClient.getOffenseCategories({ category_type: 'Major Offense SIR' }).then(r => {
      setSirCategories(r.data)
    })
  }, [])

  const columns = useMemo<ColumnDef<SIR>[]>(() => [
    { header: 'Youth', render: (s) => getYouthName(youth, s.youth_id) },
    { header: 'SIR Type', render: (s) => s.offense_category_name || 'N/A' },
    { header: 'Title', render: (s) => s.title || '—' },
    {
      header: 'Status',
      render: (s) => { const m = getStatusMapping(s.status); return <Chip label={s.status} color={m.color} icon={m.icon} size="small" variant="outlined" />; },
    },
  ], [youth])

  const handleEditClick = (sir: SIR) => {
    crud.openEdit(sir.id, {
      youth_id: sir.youth_id.toString(),
      offense_category_id: sir.offense_category_id.toString(),
      title: sir.title || '',
      description: sir.description || '',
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
          if (!crud.formData.youth_id || !crud.formData.offense_category_id) return 'Youth and SIR type are required'
          return null
        })}
        loading={crud.loading}
        saveLabel={crud.editingId ? 'Update' : 'Create'}
      >
        <Autocomplete
          options={youth}
          getOptionLabel={(option) => `${option.first_name} ${option.last_name}`}
          value={youth.find((y) => y.id.toString() === crud.formData.youth_id) || null}
          onChange={(_event, value) => {
            crud.setFormData((f) => ({ ...f, youth_id: value ? value.id.toString() : '' }))
          }}
          isOptionEqualToValue={(option, value) => option.id === value.id}
          filterOptions={(options, state) => {
            const inputValue = state.inputValue.toLowerCase()
            if (!inputValue) return options
            return options.filter((option) => {
              const label = `${option.first_name} ${option.last_name}`.toLowerCase()
              let inputIndex = 0
              for (let i = 0; i < label.length && inputIndex < inputValue.length; i++) {
                if (label[i] === inputValue[inputIndex]) inputIndex++
              }
              return inputIndex === inputValue.length
            })
          }}
          renderInput={(params) => (
            <TextField {...params} label="Youth *" placeholder="Search youth by name..." margin="normal" />
          )}
          noOptionsText="No matching youth found"
          fullWidth
        />
        <FormControl fullWidth margin="normal">
          <InputLabel>SIR Type *</InputLabel>
          <Select value={crud.formData.offense_category_id} label="SIR Type *" onChange={(e) => crud.setFormData((f) => ({ ...f, offense_category_id: e.target.value as string }))} required>
            {sirCategories.map((cat) => (
              <MenuItem key={cat.id} value={cat.id}>{cat.category_name}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField fullWidth label="Title (optional)" value={crud.formData.title}
          onChange={(e) => crud.setFormData((f) => ({ ...f, title: e.target.value }))} margin="normal" />
        <TextField fullWidth label="Description" value={crud.formData.description}
          onChange={(e) => crud.setFormData((f) => ({ ...f, description: e.target.value }))} margin="normal" multiline rows={3} />
        <FormControl fullWidth margin="normal">
          <InputLabel>Status</InputLabel>
          <Select value={crud.formData.status} label="Status" onChange={(e) => crud.setFormData((f) => ({ ...f, status: e.target.value as string }))}>
            <MenuItem value="Open">Open</MenuItem>
            <MenuItem value="In Progress">In Progress</MenuItem>
            <MenuItem value="Under Review">Under Review</MenuItem>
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
