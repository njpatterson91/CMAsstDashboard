import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getErrorMessage } from '../utils/errorHandler'

export interface CrudConfig<T, F> {
  queryKey: string[]
  listFn: () => Promise<T[]>
  createFn: (data: F) => Promise<T>
  updateFn: (id: number, data: Partial<F>) => Promise<T>
  deleteFn: (id: number) => Promise<unknown>
  entityLabel: string
  /** Additional query keys to invalidate on mutations (e.g. [['staff']] for JSW changes) */
  invalidateKeys?: string[][]
}

interface UseCrudResourceReturn<T, F> {
  items: T[]
  loading: boolean
  error: string
  setError: (msg: string) => void
  refresh: () => Promise<void>

  // Dialog state
  dialogOpen: boolean
  editingId: number | null
  formData: F
  setFormData: React.Dispatch<React.SetStateAction<F>>
  openAdd: (emptyForm: F) => void
  openEdit: (id: number, formValues: F) => void
  closeDialog: () => void

  // Delete confirm state
  deleteConfirmOpen: boolean
  requestDelete: (id: number) => void
  cancelDelete: () => void
  confirmDelete: () => Promise<void>

  // Save handler
  save: (validate?: () => string | null) => Promise<void>
}

/**
 * Generic CRUD hook backed by React Query.
 * Provides automatic caching, refetching, and cross-component data sharing.
 */
export function useCrudResource<T extends { id: number }, F>(
  config: CrudConfig<T, F>,
): UseCrudResourceReturn<T, F> {
  const queryClient = useQueryClient()
  const [error, setError] = useState('')

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formData, setFormData] = useState<F>({} as F)

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)

  // ── Query ──────────────────────────────────────────
  const { data: items = [], isLoading, refetch } = useQuery<T[]>({
    queryKey: config.queryKey,
    queryFn: config.listFn,
  })

  const invalidateAll = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: config.queryKey })
    config.invalidateKeys?.forEach((key) =>
      queryClient.invalidateQueries({ queryKey: key }),
    )
  }, [queryClient, config.queryKey, config.invalidateKeys])

  // ── Mutations ──────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: config.createFn,
    onSuccess: invalidateAll,
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<F> }) =>
      config.updateFn(id, data),
    onSuccess: invalidateAll,
  })

  const deleteMutation = useMutation({
    mutationFn: config.deleteFn,
    onSuccess: invalidateAll,
  })

  const loading = isLoading || createMutation.isPending || updateMutation.isPending || deleteMutation.isPending

  const refresh = useCallback(async () => {
    await refetch()
  }, [refetch])

  // ── Dialog helpers ─────────────────────────────────
  const openAdd = useCallback((emptyForm: F) => {
    setEditingId(null)
    setFormData(emptyForm)
    setDialogOpen(true)
  }, [])

  const openEdit = useCallback((id: number, formValues: F) => {
    setEditingId(id)
    setFormData(formValues)
    setDialogOpen(true)
  }, [])

  const closeDialog = useCallback(() => setDialogOpen(false), [])

  // ── Save ───────────────────────────────────────────
  const save = useCallback(async (validate?: () => string | null) => {
    if (validate) {
      const msg = validate()
      if (msg) { setError(msg); return }
    }
    setError('')
    try {
      if (editingId) {
        await updateMutation.mutateAsync({ id: editingId, data: formData as unknown as Partial<F> })
      } else {
        await createMutation.mutateAsync(formData)
      }
      setDialogOpen(false)
    } catch (err: unknown) {
      setError(getErrorMessage(err, `Failed to save ${config.entityLabel}`))
    }
  }, [editingId, formData, createMutation, updateMutation, config.entityLabel])

  // ── Delete confirm ─────────────────────────────────
  const requestDelete = useCallback((id: number) => {
    setDeleteConfirmId(id)
    setDeleteConfirmOpen(true)
  }, [])

  const cancelDelete = useCallback(() => {
    setDeleteConfirmOpen(false)
    setDeleteConfirmId(null)
  }, [])

  const confirmDelete = useCallback(async () => {
    if (!deleteConfirmId) return
    try {
      await deleteMutation.mutateAsync(deleteConfirmId)
      setDeleteConfirmOpen(false)
      setDeleteConfirmId(null)
    } catch (err: unknown) {
      setError(getErrorMessage(err, `Failed to delete ${config.entityLabel}`))
    }
  }, [deleteConfirmId, deleteMutation, config.entityLabel])

  return {
    items,
    loading,
    error,
    setError,
    refresh,
    dialogOpen,
    editingId,
    formData,
    setFormData,
    openAdd,
    openEdit,
    closeDialog,
    deleteConfirmOpen,
    requestDelete,
    cancelDelete,
    confirmDelete,
    save,
  }
}
