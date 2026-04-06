import React, { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import { AuthContextType, User } from '../types'

/** Default mock admin user */
export const mockAdminUser: User = {
  id: 1,
  email: 'admin@test.com',
  role: 'admin',
  full_name: 'Admin User',
  is_active: true,
  disabled_features: [],
  enabled_features: [],
}

/** Default mock regular user */
export const mockRegularUser: User = {
  id: 2,
  email: 'user@test.com',
  role: 'user',
  full_name: 'Regular User',
  is_active: true,
  disabled_features: ['admin'],
  enabled_features: ['dashboard', 'youth', 'staff', 'writeups', 'notes'],
}

/** Build a mock AuthContextType */
export function createMockAuthContext(overrides: Partial<AuthContextType> = {}): AuthContextType {
  const user = overrides.user ?? mockAdminUser
  return {
    user,
    isAuthenticated: true,
    isLoading: false,
    login: vi.fn(),
    logout: vi.fn(),
    token: 'mock-token',
    hasFeature: (key: string) => {
      if (!user) return false
      if (user.role === 'admin') return true
      return user.enabled_features?.includes(key) ?? true
    },
    ...overrides,
  }
}

interface WrapperOptions {
  authContext?: Partial<AuthContextType>
  route?: string
}

/**
 * Custom render with all required providers (Router + Auth).
 */
export function renderWithProviders(
  ui: ReactElement,
  options: WrapperOptions & Omit<RenderOptions, 'wrapper'> = {},
) {
  const { authContext, route = '/', ...renderOptions } = options
  const ctx = createMockAuthContext(authContext)

  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <MemoryRouter initialEntries={[route]}>
        <AuthContext.Provider value={ctx}>
          {children}
        </AuthContext.Provider>
      </MemoryRouter>
    )
  }

  return { ...render(ui, { wrapper: Wrapper, ...renderOptions }), authContext: ctx }
}

export * from '@testing-library/react'
export { default as userEvent } from '@testing-library/user-event'
