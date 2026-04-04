import { describe, it, expect } from 'vitest'
import { screen } from '@testing-library/react'
import { FeatureGate } from '../FeatureGate'
import { renderWithProviders, mockRegularUser } from '../../test/test-utils'

describe('FeatureGate', () => {
  it('renders children when admin (always has access)', () => {
    renderWithProviders(
      <FeatureGate featureKey="admin">
        <div>Admin Content</div>
      </FeatureGate>,
    )
    expect(screen.getByText('Admin Content')).toBeInTheDocument()
  })

  it('renders children when user has feature enabled', () => {
    renderWithProviders(
      <FeatureGate featureKey="dashboard">
        <div>Dashboard Content</div>
      </FeatureGate>,
      { authContext: { user: mockRegularUser } },
    )
    expect(screen.getByText('Dashboard Content')).toBeInTheDocument()
  })

  it('hides children when user does not have feature', () => {
    const userWithoutFeature = {
      ...mockRegularUser,
      enabled_features: ['dashboard'],
      role: 'user' as const,
    }
    renderWithProviders(
      <FeatureGate featureKey="admin">
        <div>Admin Content</div>
      </FeatureGate>,
      { authContext: { user: userWithoutFeature } },
    )
    expect(screen.queryByText('Admin Content')).not.toBeInTheDocument()
  })

  it('renders fallback when feature is disabled', () => {
    const userWithoutFeature = {
      ...mockRegularUser,
      enabled_features: ['dashboard'],
      role: 'user' as const,
    }
    renderWithProviders(
      <FeatureGate featureKey="writeups" fallback={<div>No Access</div>}>
        <div>Writeup Content</div>
      </FeatureGate>,
      { authContext: { user: userWithoutFeature } },
    )
    expect(screen.queryByText('Writeup Content')).not.toBeInTheDocument()
    expect(screen.getByText('No Access')).toBeInTheDocument()
  })

  it('renders nothing (no fallback) when feature is disabled by default', () => {
    const userWithoutFeature = {
      ...mockRegularUser,
      enabled_features: ['dashboard'],
      role: 'user' as const,
    }
    const { container } = renderWithProviders(
      <FeatureGate featureKey="sirs">
        <div>SIR Content</div>
      </FeatureGate>,
      { authContext: { user: userWithoutFeature } },
    )
    expect(screen.queryByText('SIR Content')).not.toBeInTheDocument()
    // Should render nothing (empty fragment)
    expect(container.innerHTML).toBe('')
  })
})
