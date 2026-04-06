import { describe, it, expect } from 'vitest'
import { screen } from '@testing-library/react'
import NotFoundPage from '../NotFoundPage'
import { renderWithProviders } from '../../test/test-utils'

describe('NotFoundPage', () => {
  it('renders 404 heading', () => {
    renderWithProviders(<NotFoundPage />)
    expect(screen.getByText('404')).toBeInTheDocument()
  })

  it('renders page not found message', () => {
    renderWithProviders(<NotFoundPage />)
    expect(screen.getByText('Page not found')).toBeInTheDocument()
  })

  it('renders description text', () => {
    renderWithProviders(<NotFoundPage />)
    expect(
      screen.getByText(/doesn't exist or has been moved/i),
    ).toBeInTheDocument()
  })

  it('renders back to dashboard button', () => {
    renderWithProviders(<NotFoundPage />)
    expect(screen.getByRole('button', { name: /back to dashboard/i })).toBeInTheDocument()
  })
})
