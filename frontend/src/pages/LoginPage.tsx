import React, { useContext, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Container,
  Box,
  TextField,
  Button,
  Card,
  Typography,
  Alert,
  CircularProgress,
} from '@mui/material'
import { AuthContext } from '../context/AuthContext'

const LoginPage: React.FC = () => {
  const [email, setEmail] = React.useState('admin@example.com')
  const [password, setPassword] = React.useState('password')
  const [error, setError] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const authContext = useContext(AuthContext)
  const navigate = useNavigate()

  // Auto-fill form on mount
  useEffect(() => {
    // Only restore email for convenience - password must be re-entered for security
    const savedEmail = localStorage.getItem('lastEmail')
    if (savedEmail) setEmail(savedEmail)
  }, [])

  // Note: Auto-login removed for security - password must be re-entered each session

  if (!authContext) {
    return <div>Error loading auth context</div>
  }

  const { login } = authContext

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // Save only email for convenience - never store password for security
      localStorage.setItem('lastEmail', email)
      
      await login(email, password)
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
        }}
      >
        <Card
          sx={{
            width: '100%',
            padding: 4,
            boxShadow: 3,
          }}
        >
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography variant="h3" component="h1" sx={{ fontWeight: 600, mb: 1 }}>
              CM Dashboard
            </Typography>
            <Typography variant="subtitle1" color="textSecondary">
              Case Management Assistant
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
              margin="normal"
              variant="outlined"
            />

            <TextField
              fullWidth
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
              margin="normal"
              variant="outlined"
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              disabled={loading}
              sx={{ mt: 3 }}
            >
              {loading ? <CircularProgress size={24} /> : 'Login'}
            </Button>
          </form>

          <Typography
            variant="caption"
            display="block"
            sx={{ mt: 3, textAlign: 'center', color: 'textSecondary' }}
          >
            Demo Mode: Use any email and password to login
          </Typography>
        </Card>
      </Box>
    </Container>
  )
}

export default LoginPage
