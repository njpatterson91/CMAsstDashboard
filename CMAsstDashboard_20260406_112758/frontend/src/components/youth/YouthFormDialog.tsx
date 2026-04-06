import React from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Box,
  Avatar,
  Input,
  Typography,
  FormControlLabel,
  Checkbox,
} from '@mui/material'
import { Close as CloseIcon, Image as ImageIcon } from '@mui/icons-material'

interface YouthFormDialogProps {
  open: boolean
  editingId: number | null
  formData: {
    first_name: string
    last_name: string
    date_of_birth: string
    date_of_arrival: string
    security_level: string
    jsw_id: string
    case_manager_id: string
    therapist_id: string
    status: string // 0 = active, 1 = dismissed
    phase: string
    date_off_red: string
    phase_freeze: boolean
    phase_freeze_date: string
  }
  staff: Array<{ id: number; first_name: string; last_name: string; position: string }>
  jsws: Array<{ id: number; first_name: string; last_name: string }>
  photoPreview: string
  onClose: () => void
  onSave: () => void
  onChange: (key: string, value: string) => void
  onPhotoChange: (file: File | null) => void
}

export const YouthFormDialog: React.FC<YouthFormDialogProps> = ({
  open,
  editingId,
  formData,
  staff,
  jsws,
  photoPreview,
  onClose,
  onSave,
  onChange,
  onPhotoChange,
}) => {
  const handlePhotoSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null
    onPhotoChange(file)
  }

  const caseManagers = staff.filter((s) => s.position === 'Case Manager')
  const therapists = staff.filter((s) => s.position === 'Therapist')

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        {editingId ? 'Edit Youth' : 'Add New Youth'}
        <Button onClick={onClose} size="small">
          <CloseIcon />
        </Button>
      </DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2}>
          {/* Photo Upload */}
          <Grid item xs={12} sx={{ textAlign: 'center', mb: 2 }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <Avatar
                src={photoPreview}
                sx={{ width: 120, height: 120 }}
              >
                <ImageIcon sx={{ fontSize: 60 }} />
              </Avatar>
              <Input
                type="file"
                inputProps={{ accept: 'image/*' }}
                onChange={handlePhotoSelect}
              />
              <Typography variant="caption" color="textSecondary">
                Upload a photo (optional). JPG, PNG, or GIF.
              </Typography>
            </Box>
          </Grid>

          {/* Personal Information */}
          <Grid item xs={12}>
            <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
              Personal Information
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="First Name *"
              value={formData.first_name}
              onChange={(e) => onChange('first_name', e.target.value)}
              required
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Last Name *"
              value={formData.last_name}
              onChange={(e) => onChange('last_name', e.target.value)}
              required
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Date of Birth"
              type="date"
              value={formData.date_of_birth}
              onChange={(e) => onChange('date_of_birth', e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Arrival Date"
              type="date"
              value={formData.date_of_arrival}
              onChange={(e) => onChange('date_of_arrival', e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          {/* Security & Assignments */}
          <Grid item xs={12}>
            <Typography variant="h6" sx={{ mb: 1, mt: 2, fontWeight: 600 }}>
              Security & Assignments
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <FormControl fullWidth>
              <InputLabel>Security Level</InputLabel>
              <Select
                value={formData.security_level}
                label="Security Level"
                onChange={(e) => onChange('security_level', e.target.value)}
              >
                <MenuItem value="Hardware Secure">Hardware Secure</MenuItem>
                <MenuItem value="Staff Secure">Staff Secure</MenuItem>
                <MenuItem value="Minimum">Minimum</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6}>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={formData.status}
                label="Status"
                onChange={(e) => onChange('status', e.target.value)}
              >
                <MenuItem value="0">Active</MenuItem>
                <MenuItem value="1">Dismissed</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          {/* Phase Tracking */}
          <Grid item xs={12}>
            <Typography variant="h6" sx={{ mb: 1, mt: 2, fontWeight: 600 }}>
              Phase Tracking
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Phase"
              placeholder='e.g. "2(1)", "RED LEVEL"'
              value={formData.phase}
              onChange={(e) => onChange('phase', e.target.value)}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Date off Red"
              type="date"
              value={formData.date_off_red}
              onChange={(e) => onChange('date_off_red', e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.phase_freeze}
                  onChange={(e) => onChange('phase_freeze', e.target.checked ? 'true' : 'false')}
                />
              }
              label="Phase Freeze (PF)"
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Phase Freeze Date"
              type="date"
              value={formData.phase_freeze_date}
              onChange={(e) => onChange('phase_freeze_date', e.target.value)}
              InputLabelProps={{ shrink: true }}
              disabled={!formData.phase_freeze}
            />
          </Grid>

          {/* Staff Assignments */}
          <Grid item xs={12}>
            <Typography variant="h6" sx={{ mb: 1, mt: 2, fontWeight: 600 }}>
              Staff Assignments
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <FormControl fullWidth>
              <InputLabel>JSW</InputLabel>
              <Select
                value={formData.jsw_id}
                label="JSW"
                onChange={(e) => onChange('jsw_id', e.target.value)}
              >
                <MenuItem value="">Unassigned</MenuItem>
                {jsws.map((jsw) => (
                  <MenuItem key={jsw.id} value={jsw.id.toString()}>
                    {jsw.first_name} {jsw.last_name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6}>
            <FormControl fullWidth>
              <InputLabel>Case Manager</InputLabel>
              <Select
                value={formData.case_manager_id}
                label="Case Manager"
                onChange={(e) => onChange('case_manager_id', e.target.value)}
              >
                <MenuItem value="">Unassigned</MenuItem>
                {caseManagers.map((cm) => (
                  <MenuItem key={cm.id} value={cm.id.toString()}>
                    {cm.first_name} {cm.last_name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6}>
            <FormControl fullWidth>
              <InputLabel>Therapist</InputLabel>
              <Select
                value={formData.therapist_id}
                label="Therapist"
                onChange={(e) => onChange('therapist_id', e.target.value)}
              >
                <MenuItem value="">Unassigned</MenuItem>
                {therapists.map((t) => (
                  <MenuItem key={t.id} value={t.id.toString()}>
                    {t.first_name} {t.last_name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button onClick={onSave} variant="contained" color="primary">
          {editingId ? 'Update' : 'Create'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
