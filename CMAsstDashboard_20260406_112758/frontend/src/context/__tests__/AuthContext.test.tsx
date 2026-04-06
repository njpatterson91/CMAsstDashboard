import { describe, it, expect, beforeEach } from 'vitest'
import { screen, waitFor, act } from '@testing-library/react'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthProvider, AuthContext } from '../AuthContext'
import React, { useContext } from 'react'
import { MemoryRouter } from 'react-router-dom'

// Mock the api module
vi.mock('../../services/api', () => ({
  apiClient: {
    get: vi.fn(),
    login: vi.fn(),
    defaults: { headers: { common: {} } },
  },
}))

import { apiClient } from '../../services/api'

/** Test consumer component that exposes auth state */
const AuthConsumer = () => {
  const auth = useContext(AuthContext)
  if (!auth) return <div>No Auth Context</div>
  return (
    <div>
      <div data-testid="loading">{auth.isLoading.toString()}</div>
      <div data-testid="authenticated">{auth.isAuthenticated.toString()}</div>
      <div data-testid="user">{auth.user ? auth.user.email : 'null'}</div>
      <div data-testid="has-dashboard">{auth.hasFeature('dashboard').toString()}</div>
      <button onClick={() => auth.login('admin@test.com', 'Password1')}>Login</button>
      <button onClick={auth.logout}>Logout</button>
    </div>
  )
}

const renderAuth = () => {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('starts with isLoading=true and isAuthenticated=false when no token', async () => {
    renderAuth()
    // After mount, no saved token → isLoading should become false
    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false')
    })
    expect(screen.getByTestId('authenticated').textContent).toBe('false')
    expect(screen.getByTestId('user').textContent).toBe('null')
  })

  it('restores session from saved token', async () => {
    localStorage.setItem('auth_token', 'saved-token')
    ;(apiClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { id: 1, email: 'admin@test.com', role: 'admin', enabled_features: [] },
    })

    renderAuth()

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false')
    })
    expect(screen.getByTestId('authenticated').textContent).toBe('true')
    expect(screen.getByTestId('user').textContent).toBe('admin@test.com')
  })

  it('clears auth when saved token is expired', async () => {
    localStorage.setItem('auth_token', 'expired-token')
    ;(apiClient.get as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('401'))

    renderAuth()

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false')
    })
    expect(screen.getByTestId('authenticated').textContent).toBe('false')
    expect(localStorage.getItem('auth_token')).toBeNull()
  })

  it('login sets user and token', async () => {
    const user = userEvent.setup()
    ;(apiClient.login as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { access_token: 'new-token' },
    })
    ;(apiClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { id: 1, email: 'admin@test.com', role: 'admin', enabled_features: [] },
    })

    renderAuth()

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false')
    })

    await user.click(screen.getByText('Login'))

    await waitFor(() => {
      expect(screen.getByTestId('authenticated').textContent).toBe('true')
    })
    expect(screen.getByTestId('user').textContent).toBe('admin@test.com')
    expect(localStorage.getItem('auth_token')).toBe('new-token')
  })

  it('logout clears auth state', async () => {
    const user = userEvent.setup()
    localStorage.setItem('auth_token', 'token')
    ;(apiClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { id: 1, email: 'admin@test.com', role: 'admin', enabled_features: [] },
    })

    renderAuth()

    await waitFor(() => {
      expect(screen.getByTestId('authenticated').textContent).toBe('true')
    })

    await user.click(screen.getByText('Logout'))

    expect(screen.getByTestId('authenticated').textContent).toBe('false')
    expect(screen.getByTestId('user').textContent).toBe('null')
    expect(localStorage.getItem('auth_token')).toBeNull()
  })

  it('hasFeature returns true for admin on any feature', async () => {
    localStorage.setItem('auth_token', 'token')
    ;(apiClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { id: 1, email: 'admin@test.com', role: 'admin', enabled_features: [] },
    })

    renderAuth()

    await waitFor(() => {
      expect(screen.getByTestId('authenticated').textContent).toBe('true')
    })
    expect(screen.getByTestId('has-dashboard').textContent).toBe('true')
  })
})
