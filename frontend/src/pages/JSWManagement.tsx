import { useMemo } from 'react'
import { Box, Container, Typography, Button, TextField } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import { apiClient } from '../services/api'
import type { JSW } from '../types'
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

interface JSWForm {
  first_name: string
  last_name: string
  phone: string
}

const EMPTY_FORM: JSWForm = { first_name: '', last_name: '', phone: '' }

const JSWManagement = () => {
  const crud = useCrudResource<JSW, JSWForm>({
    queryKey: ['jsw'],
    listFn: () => apiClient.listJSW().then(r => r.data),
    createFn: (d) => apiClient.createJSW(d).then(r => r.data),
    updateFn: (id, d) => apiClient.updateJSW(id, d).then(r => r.data),
    deleteFn: (id) => apiClient.deleteJSW(id),
    entityLabel: 'JSW',
    invalidateKeys: [['staff']],
  })

  const columns = useMemo<ColumnDef<JSW>[]>(() => [
    { header: 'Name', render: (j) => `${j.first_name} ${j.last_name}` },
    { header: 'Phone', render: (j) => j.phone || '-' },
  ], [])

  const handleEditClick = (member: JSW) => {
    crud.openEdit(member.id, {
      first_name: member.first_name,
      last_name: member.last_name,
      phone: member.phone || '',
    })
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ mb: 3 }}>Juvenile Services Workers (JSW)</Typography>

        <StatusAlerts error={crud.error} onClearError={() => crud.setError('')} />

        <PageToolbar
          title="JSW Members"
          actions={
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => crud.openAdd(EMPTY_FORM)} disabled={crud.loading}>
              Add JSW
            </Button>
          }
        />

        {crud.loading && crud.items.length === 0 && <LoadingSpinner />}

        {!crud.loading && crud.items.length === 0 ? (
          <EmptyState message='No JSW members yet. Click "Add JSW" to create one.' />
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
        title={crud.editingId ? 'Edit JSW' : 'Add JSW'}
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
        <TextField fullWidth label="Phone" value={crud.formData.phone}
          onChange={(e) => crud.setFormData((f) => ({ ...f, phone: e.target.value }))} margin="normal" />
      </FormDialog>

      <ConfirmDialog
        open={crud.deleteConfirmOpen}
        title="Confirm Delete"
        message="Are you sure you want to delete this JSW?"
        onConfirm={crud.confirmDelete}
        onCancel={crud.cancelDelete}
      />
    </Container>
  )
}

export default JSWManagement
