import React from 'react'
import {
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Stack,
} from '@mui/material'
import type { KBCategory, KBTag } from '../../types'

interface KnowledgeBaseFiltersProps {
  status: string
  onStatusChange: (status: string) => void
  categoryId: string
  onCategoryChange: (categoryId: string) => void
  tagId: string
  onTagChange: (tagId: string) => void
  categories: KBCategory[]
  tags: KBTag[]
  showAdminStatuses?: boolean
}

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'All statuses' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
]

const KnowledgeBaseFilters: React.FC<KnowledgeBaseFiltersProps> = ({
  status,
  onStatusChange,
  categoryId,
  onCategoryChange,
  tagId,
  onTagChange,
  categories,
  tags,
  showAdminStatuses = false,
}) => {
  const visibleStatuses = showAdminStatuses
    ? STATUS_OPTIONS
    : STATUS_OPTIONS.filter((s) => s.value === '' || s.value === 'published')

  const hasActiveFilters = status !== '' || categoryId !== '' || tagId !== ''

  return (
    <Box>
      <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Status</InputLabel>
          <Select
            value={status}
            label="Status"
            onChange={(e) => onStatusChange(e.target.value)}
          >
            {visibleStatuses.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Category</InputLabel>
          <Select
            value={categoryId}
            label="Category"
            onChange={(e) => onCategoryChange(e.target.value)}
          >
            <MenuItem value="">All categories</MenuItem>
            {categories.map((cat) => (
              <MenuItem key={cat.id} value={String(cat.id)}>{cat.name}</MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Tag</InputLabel>
          <Select
            value={tagId}
            label="Tag"
            onChange={(e) => onTagChange(e.target.value)}
          >
            <MenuItem value="">All tags</MenuItem>
            {tags.map((tag) => (
              <MenuItem key={tag.id} value={String(tag.id)}>{tag.name}</MenuItem>
            ))}
          </Select>
        </FormControl>

        {hasActiveFilters && (
          <Chip
            label="Clear filters"
            size="small"
            onDelete={() => {
              onStatusChange('')
              onCategoryChange('')
              onTagChange('')
            }}
          />
        )}
      </Stack>
    </Box>
  )
}

export default KnowledgeBaseFilters
