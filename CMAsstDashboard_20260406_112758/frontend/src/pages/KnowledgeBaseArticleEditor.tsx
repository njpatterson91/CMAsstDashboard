import React, { useState, useEffect, useCallback, useRef, useContext } from 'react'
import {
  Box,
  Typography,
  Button,
  Paper,
  Stack,
  Alert,
  CircularProgress,
} from '@mui/material'
import SaveIcon from '@mui/icons-material/Save'
import PublishIcon from '@mui/icons-material/Publish'
import { useKBArticle, useKBCategories, useKBTags } from '../hooks/queries'
import { useCreateKBArticle, useUpdateKBArticle, usePublishKBArticle } from '../hooks/mutations'
import { AuthContext } from '../context/AuthContext'
import { useSnackbar } from '../context/SnackbarContext'
import { getErrorMessage } from '../utils/errorHandler'
import { KnowledgeBaseEditor, KnowledgeBaseForm } from '../components/knowledge-base'
import type { ArticleFormData } from '../components/knowledge-base'
import type { KBArticleStatus } from '../types'

interface KnowledgeBaseArticleEditorProps {
  id?: string
  slug?: string
}

const EMPTY_FORM: ArticleFormData = {
  title: '',
  slug: '',
  summary: '',
  status: 'draft',
  visibility: 'all',
  category_id: '',
  tag_ids: [],
  is_featured: false,
  is_pinned: false,
}

const AUTOSAVE_DELAY = 5000

const KnowledgeBaseArticleEditor: React.FC<KnowledgeBaseArticleEditorProps> = ({ id, slug }) => {
  const identifier = id || slug || ''
  const isNew = !identifier
  const authContext = useContext(AuthContext)
  const isAdmin = authContext?.user?.role === 'admin'

  const { data: existingArticle, isLoading: articleLoading } = useKBArticle(identifier as string)
  const { data: categories = [] } = useKBCategories()
  const { data: tags = [] } = useKBTags()

  const createArticle = useCreateKBArticle()
  const updateArticle = useUpdateKBArticle()
  const publishArticle = usePublishKBArticle()

  const [formData, setFormData] = useState<ArticleFormData>(EMPTY_FORM)
  const [content, setContent] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const { showSnackbar } = useSnackbar()
  const [savedArticleId, setSavedArticleId] = useState<number | null>(id ? Number(id) : null)
  const [isDirty, setIsDirty] = useState(false)

  // Autosave timer ref
  const autosaveTimer = useRef<ReturnType<typeof setTimeout>>()

  // Populate form from existing article
  useEffect(() => {
    if (existingArticle) {
      setFormData({
        title: existingArticle.title,
        slug: existingArticle.slug,
        summary: existingArticle.summary || '',
        status: existingArticle.status as KBArticleStatus,
        visibility: existingArticle.visibility as 'all' | 'admin_only',
        category_id: existingArticle.category_id ?? '',
        tag_ids: existingArticle.tags.map((t) => t.id),
        is_featured: existingArticle.is_featured,
        is_pinned: existingArticle.is_pinned,
      })
      setContent(existingArticle.content)
      setSavedArticleId(existingArticle.id)
    }
  }, [existingArticle])

  const validate = (): boolean => {
    const errs: Record<string, string> = {}
    if (!formData.title.trim()) errs.title = 'Title is required'
    if (!content.trim()) errs.content = 'Content is required'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSave = useCallback(async (withToast = true) => {
    if (!validate()) return

    try {
      const payload = {
        title: formData.title,
        slug: formData.slug || undefined,
        summary: formData.summary || undefined,
        content,
        status: formData.status,
        visibility: formData.visibility,
        category_id: formData.category_id === '' ? undefined : Number(formData.category_id),
        tag_ids: formData.tag_ids,
        is_featured: formData.is_featured,
        is_pinned: formData.is_pinned,
      }

      if (savedArticleId) {
        await updateArticle.mutateAsync({ id: savedArticleId, ...payload })
      } else {
        const created = await createArticle.mutateAsync(payload)
        setSavedArticleId(created.id)
      }

      setIsDirty(false)
      if (withToast) {
        showSnackbar('Article saved', 'success')
      }
    } catch (err: unknown) {
      showSnackbar(getErrorMessage(err, 'Failed to save'), 'error')
    }
  }, [formData, content, savedArticleId, createArticle, updateArticle])

  // Track dirty state and trigger autosave for drafts
  const handleFormChange = (newData: ArticleFormData) => {
    setFormData(newData)
    setIsDirty(true)
  }

  const handleContentChange = (newContent: string) => {
    setContent(newContent)
    setIsDirty(true)
  }

  // Autosave draft
  useEffect(() => {
    if (!isDirty || formData.status !== 'draft' || !formData.title.trim()) return

    if (autosaveTimer.current) clearTimeout(autosaveTimer.current)
    autosaveTimer.current = setTimeout(() => {
      handleSave(false)
    }, AUTOSAVE_DELAY)

    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current)
    }
  }, [isDirty, formData, content, handleSave])

  const handlePublish = async () => {
    if (!validate()) return
    // Save first, then publish
    await handleSave(false)
    if (savedArticleId) {
      try {
        await publishArticle.mutateAsync(savedArticleId)
        setFormData((prev) => ({ ...prev, status: 'published' }))
        showSnackbar('Article published!', 'success')
      } catch (err: unknown) {
        showSnackbar(getErrorMessage(err, 'Failed to publish'), 'error')
      }
    }
  }

  const isSaving = createArticle.isPending || updateArticle.isPending || publishArticle.isPending

  if (!isNew && articleLoading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box sx={{ p: 3, maxWidth: 1100, mx: 'auto' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Typography variant="h5" fontWeight={600}>
            {isNew ? 'New Article' : 'Edit Article'}
          </Typography>
          {isDirty && formData.status === 'draft' && (
            <Typography variant="caption" color="text.secondary">(unsaved)</Typography>
          )}
        </Stack>

        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            startIcon={<SaveIcon />}
            onClick={() => handleSave(true)}
            disabled={isSaving}
          >
            {isSaving ? 'Saving…' : 'Save'}
          </Button>
          <Button
            variant="contained"
            startIcon={<PublishIcon />}
            onClick={handlePublish}
            disabled={isSaving || formData.status === 'published'}
          >
            Publish
          </Button>
        </Stack>
      </Stack>

      {/* Metadata form */}
      <Paper sx={{ p: 2.5, mb: 3 }}>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1.5 }}>
          Article Details
        </Typography>
        <KnowledgeBaseForm
          data={formData}
          onChange={handleFormChange}
          categories={categories}
          tags={tags}
          isAdmin={isAdmin}
          errors={errors}
        />
      </Paper>

      {/* Content editor */}
      <Paper sx={{ p: 2.5 }}>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1.5 }}>
          Content
        </Typography>
        {errors.content && (
          <Alert severity="error" sx={{ mb: 2 }}>{errors.content}</Alert>
        )}
        <KnowledgeBaseEditor value={content} onChange={handleContentChange} />
      </Paper>

    </Box>
  )
}

export default KnowledgeBaseArticleEditor
