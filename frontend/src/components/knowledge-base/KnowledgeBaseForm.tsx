import React from 'react'
import {
  Box,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Stack,
  Typography,
  Autocomplete,
  FormControlLabel,
  Switch,
} from '@mui/material'
import type { KBCategory, KBTag, KBArticleStatus, KBVisibility } from '../../types'

export interface ArticleFormData {
  title: string
  slug: string
  summary: string
  status: KBArticleStatus
  visibility: KBVisibility
  category_id: number | ''
  tag_ids: number[]
  is_featured: boolean
  is_pinned: boolean
}

interface KnowledgeBaseFormProps {
  data: ArticleFormData
  onChange: (data: ArticleFormData) => void
  categories: KBCategory[]
  tags: KBTag[]
  isAdmin?: boolean
  errors?: Record<string, string>
}

const KnowledgeBaseForm: React.FC<KnowledgeBaseFormProps> = ({
  data,
  onChange,
  categories,
  tags,
  isAdmin = false,
  errors = {},
}) => {
  const update = (patch: Partial<ArticleFormData>) => onChange({ ...data, ...patch })

  const selectedTags = tags.filter((t) => data.tag_ids.includes(t.id))

  return (
    <Box>
      <Stack spacing={2.5}>
        <TextField
          label="Title"
          required
          fullWidth
          value={data.title}
          onChange={(e) => update({ title: e.target.value })}
          error={!!errors.title}
          helperText={errors.title}
        />

        <TextField
          label="Slug"
          fullWidth
          value={data.slug}
          onChange={(e) => update({ slug: e.target.value })}
          helperText={errors.slug || 'URL-friendly identifier. Auto-generated from title if empty.'}
          error={!!errors.slug}
          placeholder="auto-generated"
        />

        <TextField
          label="Summary"
          fullWidth
          multiline
          rows={2}
          value={data.summary}
          onChange={(e) => update({ summary: e.target.value })}
          helperText={`${data.summary.length}/500 — Short description shown in article list`}
          inputProps={{ maxLength: 500 }}
        />

        <Stack direction="row" spacing={2}>
          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel>Status</InputLabel>
            <Select
              value={data.status}
              label="Status"
              onChange={(e) => update({ status: e.target.value as KBArticleStatus })}
            >
              <MenuItem value="draft">Draft</MenuItem>
              <MenuItem value="published">Published</MenuItem>
              {isAdmin && <MenuItem value="archived">Archived</MenuItem>}
            </Select>
          </FormControl>

          {isAdmin && (
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel>Visibility</InputLabel>
              <Select
                value={data.visibility}
                label="Visibility"
                onChange={(e) => update({ visibility: e.target.value as KBVisibility })}
              >
                <MenuItem value="all">Everyone</MenuItem>
                <MenuItem value="admin_only">Admin only</MenuItem>
              </Select>
            </FormControl>
          )}

          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>Category</InputLabel>
            <Select
              value={data.category_id === '' ? '' : String(data.category_id)}
              label="Category"
              onChange={(e) => update({ category_id: e.target.value ? Number(e.target.value) : '' })}
            >
              <MenuItem value="">None</MenuItem>
              {categories.map((cat) => (
                <MenuItem key={cat.id} value={String(cat.id)}>{cat.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>

        <Autocomplete
          multiple
          options={tags}
          value={selectedTags}
          getOptionLabel={(option) => option.name}
          onChange={(_, newValue) => update({ tag_ids: newValue.map((t) => t.id) })}
          renderTags={(value, getTagProps) =>
            value.map((option, index) => {
              const { key, ...chipProps } = getTagProps({ index })
              return <Chip key={key} label={option.name} size="small" {...chipProps} />
            })
          }
          renderInput={(params) => (
            <TextField {...params} label="Tags" placeholder="Select tags…" size="small" />
          )}
        />

        {isAdmin && (
          <Stack direction="row" spacing={2}>
            <FormControlLabel
              control={
                <Switch
                  checked={data.is_featured}
                  onChange={(e) => update({ is_featured: e.target.checked })}
                  size="small"
                />
              }
              label={<Typography variant="body2">Featured</Typography>}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={data.is_pinned}
                  onChange={(e) => update({ is_pinned: e.target.checked })}
                  size="small"
                />
              }
              label={<Typography variant="body2">Pinned</Typography>}
            />
          </Stack>
        )}
      </Stack>
    </Box>
  )
}

export default KnowledgeBaseForm
