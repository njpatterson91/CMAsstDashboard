import { describe, it, expect, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LoginPage from '../LoginPage'
import { renderWithProviders } from '../../test/test-utils'

describe('LoginPage', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  it('renders login form', () => {
    renderWithProviders(<LoginPage />, {
      authContext: { isAuthenticated: false, isLoading: false },
    })
    expect(screen.getByText('CM Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Case Management Assistant')).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /login/i })).toBeInTheDocument()
  })

  it('shows session expired info when flag is set', () => {
    sessionStorage.setItem('session_expired', 'true')
    renderWithProviders(<LoginPage />, {
      authContext: { isAuthenticated: false, isLoading: false },
    })
    expect(screen.getByText(/session has expired/i)).toBeInTheDocument()
  })

  it('restores saved email from localStorage', () => {
    localStorage.setItem('lastEmail', 'saved@test.com')
    renderWithProviders(<LoginPage />, {
      authContext: { isAuthenticated: false, isLoading: false },
    })
    const emailInput = screen.getByLabelText(/email/i) as HTMLInputElement
    expect(emailInput.value).toBe('saved@test.com')
  })

  it('calls login on form submit', async () => {
    const user = userEvent.setup()
    const loginFn = vi.fn()

    renderWithProviders(<LoginPage />, {
      authContext: { isAuthenticated: false, isLoading: false, login: loginFn },
    })

    await user.type(screen.getByLabelText(/email/i), 'admin@test.com')
    await user.type(screen.getByLabelText(/password/i), 'Password1')
    await user.click(screen.getByRole('button', { name: /login/i }))

    expect(loginFn).toHaveBeenCalledWith('admin@test.com', 'Password1')
  })

  it('shows error when login fails', async () => {
    const user = userEvent.setup()
    const loginFn = vi.fn().mockRejectedValue(new Error('Invalid email or password'))

    renderWithProviders(<LoginPage />, {
      authContext: { isAuthenticated: false, isLoading: false, login: loginFn },
    })

    await user.type(screen.getByLabelText(/email/i), 'bad@test.com')
    await user.type(screen.getByLabelText(/password/i), 'wrong')
    await user.click(screen.getByRole('button', { name: /login/i }))

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument()
  })

  it('does not show hardcoded credentials', () => {
    renderWithProviders(<LoginPage />, {
      authContext: { isAuthenticated: false, isLoading: false },
    })
    // Password field should be empty — no pre-filled credentials
    const passwordInput = screen.getByLabelText(/password/i) as HTMLInputElement
    expect(passwordInput.value).toBe('')
  })
})
