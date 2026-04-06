import { useMemo } from 'react'
import { Box, Container, Typography, Button, TextField } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import { apiClient } from '../services/api'
import type { Staff } from '../types'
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

interface StaffForm {
  first_name: string
  last_name: string
  position: string
  phone: string
  email: string
}

const EMPTY_FORM: StaffForm = { first_name: '', last_name: '', position: '', phone: '', email: '' }

const StaffManagement = () => {
  const crud = useCrudResource<Staff, StaffForm>({
    queryKey: ['staff'],
    listFn: () => apiClient.listStaff().then(r => r.data),
    createFn: (d) => apiClient.createStaff(d).then(r => r.data),
    updateFn: (id, d) => apiClient.updateStaff(id, d).then(r => r.data),
    deleteFn: (id) => apiClient.deleteStaff(id),
    entityLabel: 'staff',
  })

  const columns = useMemo<ColumnDef<Staff>[]>(() => [
    { header: 'Name', render: (s) => `${s.first_name} ${s.last_name}` },
    { header: 'Position', render: (s) => s.position },
    { header: 'Phone', render: (s) => s.phone || '-' },
    { header: 'Email', render: (s) => s.email || '-' },
  ], [])

  const handleEditClick = (member: Staff) => {
    crud.openEdit(member.id, {
      first_name: member.first_name,
      last_name: member.last_name,
      position: member.position,
      phone: member.phone || '',
      email: member.email || '',
    })
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ mb: 3 }}>Staff Management</Typography>

        <StatusAlerts error={crud.error} onClearError={() => crud.setError('')} />

        <PageToolbar
          title="Staff Members"
          actions={
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => crud.openAdd(EMPTY_FORM)} disabled={crud.loading}>
              Add Staff
            </Button>
          }
        />

        {crud.loading && crud.items.length === 0 && <LoadingSpinner />}

        {!crud.loading && crud.items.length === 0 ? (
          <EmptyState message='No staff members yet. Click "Add Staff" to create one.' />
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
        title={crud.editingId ? 'Edit Staff Member' : 'Add Staff Member'}
        onClose={crud.closeDialog}
        onSave={() => crud.save(() => {
          if (!crud.formData.first_name || !crud.formData.last_name || !crud.formData.position) return 'First name, last name, and position are required'
          return null
        })}
        loading={crud.loading}
      >
        <TextField fullWidth label="First Name" value={crud.formData.first_name}
          onChange={(e) => crud.setFormData((f) => ({ ...f, first_name: e.target.value }))} margin="normal" required />
        <TextField fullWidth label="Last Name" value={crud.formData.last_name}
          onChange={(e) => crud.setFormData((f) => ({ ...f, last_name: e.target.value }))} margin="normal" required />
        <TextField fullWidth label="Position" value={crud.formData.position}
          onChange={(e) => crud.setFormData((f) => ({ ...f, position: e.target.value }))} margin="normal" required placeholder="e.g., Case Manager, Therapist" />
        <TextField fullWidth label="Extension (4-digit)" type="number" value={crud.formData.phone}
          onChange={(e) => crud.setFormData((f) => ({ ...f, phone: e.target.value }))} margin="normal" placeholder="e.g., 1234"
          inputProps={{ maxLength: 4, min: 0, max: 9999 }} />
        <TextField fullWidth label="Email" type="email" value={crud.formData.email}
          onChange={(e) => crud.setFormData((f) => ({ ...f, email: e.target.value }))} margin="normal" />
      </FormDialog>

      <ConfirmDialog
        open={crud.deleteConfirmOpen}
        title="Confirm Delete"
        message="Are you sure you want to delete this staff member?"
        onConfirm={crud.confirmDelete}
        onCancel={crud.cancelDelete}
      />
    </Container>
  )
}

export default StaffManagement

