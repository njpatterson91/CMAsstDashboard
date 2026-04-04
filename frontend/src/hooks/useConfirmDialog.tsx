import { useState, useCallback } from 'react'
import ConfirmDialog from '../components/common/ConfirmDialog'

interface ConfirmOptions {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  confirmColor?: 'error' | 'primary' | 'secondary' | 'warning'
}

/**
 * Hook that provides an imperative confirm dialog to replace native confirm().
 *
 * Usage:
 *   const { confirm, ConfirmDialogComponent } = useConfirmDialog()
 *
 *   const handleDelete = async () => {
 *     const ok = await confirm({ title: 'Delete?', message: 'This cannot be undone.' })
 *     if (!ok) return
 *     // proceed with delete
 *   }
 *
 *   return <>{...}<ConfirmDialogComponent /></>
 */
export function useConfirmDialog() {
  const [state, setState] = useState<{
    open: boolean
    options: ConfirmOptions
    resolve: ((value: boolean) => void) | null
  }>({
    open: false,
    options: { title: '', message: '' },
    resolve: null,
  })

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise<boolean>((resolve) => {
      setState({ open: true, options, resolve })
    })
  }, [])

  const handleConfirm = useCallback(() => {
    state.resolve?.(true)
    setState((prev) => ({ ...prev, open: false, resolve: null }))
  }, [state.resolve])

  const handleCancel = useCallback(() => {
    state.resolve?.(false)
    setState((prev) => ({ ...prev, open: false, resolve: null }))
  }, [state.resolve])

  const ConfirmDialogComponent = (
    <ConfirmDialog
      open={state.open}
      title={state.options.title}
      message={state.options.message}
      confirmLabel={state.options.confirmLabel}
      cancelLabel={state.options.cancelLabel}
      confirmColor={state.options.confirmColor}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    />
  )

  return { confirm, ConfirmDialogComponent }
}
