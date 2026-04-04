import React from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  CircularProgress,
} from '@mui/material'

interface FormDialogProps {
  open: boolean
  title: string
  onClose: () => void
  onSave: () => void
  loading?: boolean
  saveLabel?: string
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  children: React.ReactNode
}

/** Generic form dialog: title, scrollable content, cancel/save footer. */
const FormDialog: React.FC<FormDialogProps> = ({
  open,
  title,
  onClose,
  onSave,
  loading = false,
  saveLabel = 'Save',
  maxWidth = 'sm',
  children,
}) => (
  <Dialog open={open} onClose={onClose} maxWidth={maxWidth} fullWidth>
    <DialogTitle>{title}</DialogTitle>
    <DialogContent sx={{ pt: 2 }}>{children}</DialogContent>
    <DialogActions>
      <Button onClick={onClose}>Cancel</Button>
      <Button onClick={onSave} variant="contained" disabled={loading}>
        {loading ? <CircularProgress size={24} /> : saveLabel}
      </Button>
    </DialogActions>
  </Dialog>
)

export default FormDialog
