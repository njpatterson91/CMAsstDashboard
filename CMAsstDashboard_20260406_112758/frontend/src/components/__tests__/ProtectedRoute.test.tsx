import { describe, it, expect } from 'vitest'
import { screen } from '@testing-library/react'
import { ProtectedRoute } from '../ProtectedRoute'
import { renderWithProviders } from '../../test/test-utils'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthContext } from '../../context/AuthContext'
import { createMockAuthContext } from '../../test/test-utils'

describe('ProtectedRoute', () => {
  it('renders children when authenticated', () => {
    renderWithProviders(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>,
    )
    expect(screen.getByText('Protected Content')).toBeInTheDocument()
  })

  it('shows loading spinner when isLoading', () => {
    renderWithProviders(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>,
      { authContext: { isLoading: true } },
    )
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument()
    expect(screen.getByText('Verifying session...')).toBeInTheDocument()
  })

  it('redirects to login when not authenticated', () => {
    renderWithProviders(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>,
      { authContext: { isAuthenticated: false, isLoading: false } },
    )
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument()
  })

  it('redirects when authContext is undefined', () => {
    // Render without the AuthContext provider
    const { queryByText } = render(
      <MemoryRouter>
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      </MemoryRouter>,
    )
    expect(queryByText('Protected Content')).not.toBeInTheDocument()
  })
})
