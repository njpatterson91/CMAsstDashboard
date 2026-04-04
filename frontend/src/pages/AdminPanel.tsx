import { useState, useEffect, useContext, useCallback } from 'react'
import {
  Container,
  Card,
  CardContent,
  Button,
  Box,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Switch,
  FormControlLabel,
  Select,
  MenuItem,
  IconButton,
  Collapse,
  Divider,
  TextField,
} from '@mui/material'
import {
  Delete as DeleteIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  PersonAdd as PersonAddIcon,
} from '@mui/icons-material'
import { apiClient, API_BASE_URL } from '../services/api'
import { AuthContext } from '../context/AuthContext'
import type { User, FeatureInfo } from '../types'

const AdminPanel = () => {
  const authContext = useContext(AuthContext)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // User management state
  const [users, setUsers] = useState<User[]>([])
  const [features, setFeatures] = useState<FeatureInfo[]>([])
  const [expandedUserId, setExpandedUserId] = useState<number | null>(null)
  const [savingUserId, setSavingUserId] = useState<number | null>(null)

  // Create user state
  const [openCreateDialog, setOpenCreateDialog] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newFullName, setNewFullName] = useState('')
  const [newRole, setNewRole] = useState('user')

  // Delete user state
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null)

  const fetchUsers = useCallback(async () => {
    try {
      const [usersRes, featuresRes] = await Promise.all([
        apiClient.listUsers(),
        apiClient.getFeatures(),
      ])
      setUsers(usersRes.data)
      setFeatures(featuresRes.data)
    } catch {
      setError('Failed to load users')
    }
  }, [])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  // ── User actions ──
  const handleToggleActive = async (user: User) => {
    setSavingUserId(user.id!)
    try {
      await apiClient.updateUser(user.id!, { is_active: !user.is_active })
      await fetchUsers()
      setSuccess(`${user.email} ${user.is_active ? 'deactivated' : 'activated'}`)
    } catch {
      setError('Failed to update user')
    } finally {
      setSavingUserId(null)
    }
  }

  const handleRoleChange = async (user: User, role: string) => {
    setSavingUserId(user.id!)
    try {
      await apiClient.updateUser(user.id!, { role })
      await fetchUsers()
      setSuccess(`${user.email} role changed to ${role}`)
    } catch {
      setError('Failed to update role')
    } finally {
      setSavingUserId(null)
    }
  }

  const handleToggleFeature = async (user: User, featureKey: string) => {
    setSavingUserId(user.id!)
    const currentDisabled = user.disabled_features || []
    const isCurrentlyDisabled = currentDisabled.includes(featureKey)
    const newDisabled = isCurrentlyDisabled
      ? currentDisabled.filter((k) => k !== featureKey)
      : [...currentDisabled, featureKey]
    try {
      await apiClient.updateUser(user.id!, { disabled_features: newDisabled })
      await fetchUsers()
    } catch {
      setError('Failed to update features')
    } finally {
      setSavingUserId(null)
    }
  }

  const handleDeleteUser = async () => {
    if (!deleteTarget) return
    setLoading(true)
    try {
      await apiClient.deleteUser(deleteTarget.id!)
      setDeleteTarget(null)
      await fetchUsers()
      setSuccess('User deleted')
    } catch {
      setError('Failed to delete user')
    } finally {
      setLoading(false)
    }
  }

  // ── Create user ──
  const handleCreateUser = async () => {
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      await apiClient.createUser({ email: newEmail, password: newPassword, full_name: newFullName || undefined, role: newRole })
      setOpenCreateDialog(false)
      setNewEmail('')
      setNewPassword('')
      setNewFullName('')
      setNewRole('user')
      await fetchUsers()
      setSuccess('User created successfully')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create user')
    } finally {
      setLoading(false)
    }
  }

  const isSelf = (u: User) => u.id === authContext?.user?.id

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
          Admin Panel
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Manage users, features, and system configuration
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>Users</Typography>
        <Button
          variant="contained"
          startIcon={<PersonAddIcon />}
          onClick={() => setOpenCreateDialog(true)}
        >
          Create User
        </Button>
      </Box>

      {/* ───── User Management ───── */}
      <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell />
                <TableCell><strong>Name</strong></TableCell>
                <TableCell><strong>Email</strong></TableCell>
                <TableCell><strong>Role</strong></TableCell>
                <TableCell><strong>Active</strong></TableCell>
                <TableCell><strong>Features</strong></TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((u) => (
                <>
                  <TableRow key={u.id} hover>
                    <TableCell>
                      <IconButton
                        size="small"
                        onClick={() => setExpandedUserId(expandedUserId === u.id ? null : u.id!)}
                        aria-label="Toggle user details"
                      >
                        {expandedUserId === u.id ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                      </IconButton>
                    </TableCell>
                    <TableCell>{u.full_name || '—'}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <Select
                        size="small"
                        value={u.role}
                        disabled={isSelf(u) || savingUserId === u.id}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                        sx={{ minWidth: 100 }}
                      >
                        <MenuItem value="user">User</MenuItem>
                        <MenuItem value="admin">Admin</MenuItem>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={u.is_active}
                        disabled={isSelf(u) || savingUserId === u.id}
                        onChange={() => handleToggleActive(u)}
                        color="success"
                      />
                    </TableCell>
                    <TableCell>
                      {u.role === 'admin' ? (
                        <Chip label="All (admin)" size="small" color="primary" variant="outlined" />
                      ) : (
                        <Chip
                          label={`${u.enabled_features?.length ?? 0} / ${features.length}`}
                          size="small"
                          color={(u.disabled_features?.length ?? 0) > 0 ? 'warning' : 'success'}
                          variant="outlined"
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      {!isSelf(u) && (
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => setDeleteTarget(u)}
                          disabled={savingUserId === u.id}
                          aria-label="Delete user"
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      )}
                    </TableCell>
                  </TableRow>

                  {/* Expanded row — feature toggles */}
                  <TableRow key={`${u.id}-features`}>
                    <TableCell colSpan={7} sx={{ py: 0, borderBottom: expandedUserId === u.id ? undefined : 'none' }}>
                      <Collapse in={expandedUserId === u.id} timeout="auto" unmountOnExit>
                        <Box sx={{ py: 2, px: 1 }}>
                          <Typography variant="subtitle2" sx={{ mb: 1 }}>
                            Feature Access for {u.full_name || u.email}
                            {u.role === 'admin' && ' (admins always have all features)'}
                          </Typography>
                          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                            {features.map((f) => {
                              const isDisabled = (u.disabled_features || []).includes(f.key)
                              return (
                                <FormControlLabel
                                  key={f.key}
                                  control={
                                    <Switch
                                      size="small"
                                      checked={!isDisabled}
                                      disabled={u.role === 'admin' || savingUserId === u.id}
                                      onChange={() => handleToggleFeature(u, f.key)}
                                    />
                                  }
                                  label={f.label}
                                  sx={{ minWidth: 180, mr: 2 }}
                                />
                              )
                            })}
                          </Box>
                        </Box>
                      </Collapse>
                    </TableCell>
                  </TableRow>
                </>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

      {/* System Information */}
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
            System Information
          </Typography>
          <Divider sx={{ my: 1 }} />
          <Typography variant="body2"><strong>API Endpoint:</strong> {API_BASE_URL}</Typography>
        </CardContent>
      </Card>

      {/* ── Create User Dialog ── */}
      <Dialog open={openCreateDialog} onClose={() => setOpenCreateDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create User</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <TextField
            fullWidth
            label="Email"
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            required
            margin="normal"
          />
          <TextField
            fullWidth
            label="Full Name"
            value={newFullName}
            onChange={(e) => setNewFullName(e.target.value)}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            margin="normal"
            helperText="Min 8 chars, must include uppercase, lowercase, and digit"
          />
          <Select
            fullWidth
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            sx={{ mt: 2 }}
          >
            <MenuItem value="user">User</MenuItem>
            <MenuItem value="admin">Admin</MenuItem>
          </Select>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCreateDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleCreateUser}
            disabled={loading || !newEmail || !newPassword}
          >
            {loading ? <CircularProgress size={20} /> : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Delete User Confirmation Dialog ── */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Delete User</DialogTitle>
        <DialogContent>
          <Typography>
            Permanently delete <strong>{deleteTarget?.email}</strong>? This cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleDeleteUser} disabled={loading}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}

export default AdminPanel
