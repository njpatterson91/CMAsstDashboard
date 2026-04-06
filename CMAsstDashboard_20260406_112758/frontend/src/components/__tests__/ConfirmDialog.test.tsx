import { describe, it, expect } from 'vitest'
import { screen } from '@testing-library/react'
import { ConfirmDialog } from '../../components/common'
import { renderWithProviders } from '../../test/test-utils'

describe('ConfirmDialog', () => {
  const defaultProps = {
    open: true,
    title: 'Delete Item',
    message: 'Are you sure you want to delete this?',
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
  }

  it('renders title and message when open', () => {
    renderWithProviders(<ConfirmDialog {...defaultProps} />)
    expect(screen.getByText('Delete Item')).toBeInTheDocument()
    expect(screen.getByText('Are you sure you want to delete this?')).toBeInTheDocument()
  })

  it('does not render when closed', () => {
    renderWithProviders(<ConfirmDialog {...defaultProps} open={false} />)
    expect(screen.queryByText('Delete Item')).not.toBeInTheDocument()
  })

  it('renders default button labels', () => {
    renderWithProviders(<ConfirmDialog {...defaultProps} />)
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
  })

  it('renders custom button labels', () => {
    renderWithProviders(
      <ConfirmDialog {...defaultProps} confirmLabel="Yes, Delete" cancelLabel="No" />,
    )
    expect(screen.getByRole('button', { name: 'Yes, Delete' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'No' })).toBeInTheDocument()
  })

  it('calls onConfirm when confirm button is clicked', async () => {
    const onConfirm = vi.fn()
    renderWithProviders(<ConfirmDialog {...defaultProps} onConfirm={onConfirm} />)
    screen.getByRole('button', { name: 'Confirm' }).click()
    expect(onConfirm).toHaveBeenCalledOnce()
  })

  it('calls onCancel when cancel button is clicked', async () => {
    const onCancel = vi.fn()
    renderWithProviders(<ConfirmDialog {...defaultProps} onCancel={onCancel} />)
    screen.getByRole('button', { name: 'Cancel' }).click()
    expect(onCancel).toHaveBeenCalledOnce()
  })
})
