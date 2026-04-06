import { useMemo } from 'react'
import { Box, Container, Typography, Button, TextField } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import { apiClient } from '../services/api'
import type { Contractor } from '../types'
import {
  StatusAlerts,
  LoadingSpinner,
  EmptyState,
  DataTable,
  FormDialog,
  ConfirmDialog,
  PageToolbar,
} from '../components/common'
import type { ColumnDef } from '../components/common'
import { useCrudResource } from '../hooks/useCrudResource'

interface ContractorForm {
  first_name: string
  last_name: string
  company: string
  position: string
  phone: string
  email: string
}

const EMPTY_FORM: ContractorForm = { first_name: '', last_name: '', company: '', position: '', phone: '', email: '' }

const ContractorManagement = () => {
  const crud = useCrudResource<Contractor, ContractorForm>({
    queryKey: ['contractors'],
    listFn: () => apiClient.listContractors().then(r => r.data),
    createFn: (d) => apiClient.createContractor(d).then(r => r.data),
    updateFn: (id, d) => apiClient.updateContractor(id, d).then(r => r.data),
    deleteFn: (id) => apiClient.deleteContractor(id),
    entityLabel: 'contractor',
    invalidateKeys: [['staff']],
  })

  const columns = useMemo<ColumnDef<Contractor>[]>(() => [
    { header: 'Name', render: (c) => `${c.first_name} ${c.last_name}` },
    { header: 'Company', render: (c) => c.company || '-' },
    { header: 'Position', render: (c) => c.position || '-' },
    { header: 'Phone', render: (c) => c.phone || '-' },
    { header: 'Email', render: (c) => c.email || '-' },
  ], [])

  const handleEditClick = (contractor: Contractor) => {
    crud.openEdit(contractor.id, {
      first_name: contractor.first_name,
      last_name: contractor.last_name,
      company: contractor.company || '',
      position: contractor.position || '',
      phone: contractor.phone || '',
      email: contractor.email || '',
    })
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ mb: 3 }}>Contractor Management</Typography>

        <StatusAlerts error={crud.error} onClearError={() => crud.setError('')} />

        <PageToolbar
          title="Contractors"
          actions={
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => crud.openAdd(EMPTY_FORM)} disabled={crud.loading}>
              Add Contractor
            </Button>
          }
        />

        {crud.loading && crud.items.length === 0 && <LoadingSpinner />}

        {!crud.loading && crud.items.length === 0 ? (
          <EmptyState message='No contractors yet. Click "Add Contractor" to create one.' />
        ) : (
          <DataTable
            columns={columns}
            data={crud.items}
            onEdit={handleEditClick}
            onDelete={(m) => crud.requestDelete(m.id)}
            disabled={crud.loading}
          />
        )}
      </Box>

      <FormDialog
        open={crud.dialogOpen}
        title={crud.editingId ? 'Edit Contractor' : 'Add Contractor'}
        onClose={crud.closeDialog}
        onSave={() => crud.save(() => {
          if (!crud.formData.first_name || !crud.formData.last_name) return 'First name and last name are required'
          return null
        })}
        loading={crud.loading}
      >
        <TextField fullWidth label="First Name" value={crud.formData.first_name}
          onChange={(e) => crud.setFormData((f) => ({ ...f, first_name: e.target.value }))} margin="normal" required />
        <TextField fullWidth label="Last Name" value={crud.formData.last_name}
          onChange={(e) => crud.setFormData((f) => ({ ...f, last_name: e.target.value }))} margin="normal" required />
        <TextField fullWidth label="Company" value={crud.formData.company}
          onChange={(e) => crud.setFormData((f) => ({ ...f, company: e.target.value }))} margin="normal" />
        <TextField fullWidth label="Position" value={crud.formData.position}
          onChange={(e) => crud.setFormData((f) => ({ ...f, position: e.target.value }))} margin="normal" placeholder="e.g., Counselor, Instructor" />
        <TextField fullWidth label="Phone" value={crud.formData.phone}
          onChange={(e) => crud.setFormData((f) => ({ ...f, phone: e.target.value }))} margin="normal" />
        <TextField fullWidth label="Email" type="email" value={crud.formData.email}
          onChange={(e) => crud.setFormData((f) => ({ ...f, email: e.target.value }))} margin="normal" />
      </FormDialog>

      <ConfirmDialog
        open={crud.deleteConfirmOpen}
        title="Confirm Delete"
        message="Are you sure you want to delete this contractor?"
        onConfirm={crud.confirmDelete}
        onCancel={crud.cancelDelete}
      />
    </Container>
  )
}

export default ContractorManagement
