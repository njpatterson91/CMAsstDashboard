import React from 'react'
import {
  Box,
  Stack,
  Typography,
  Pagination,
  CircularProgress,
  Alert,
} from '@mui/material'
import ArticleIcon from '@mui/icons-material/Article'
import KnowledgeBaseArticleCard from './KnowledgeBaseArticleCard'
import type { KBArticleListItem } from '../../types'

interface KnowledgeBaseListProps {
  articles: KBArticleListItem[]
  total: number
  page: number
  pageSize: number
  onPageChange: (page: number) => void
  onArticleClick: (article: KBArticleListItem) => void
  isLoading: boolean
  error?: string | null
}

const KnowledgeBaseList: React.FC<KnowledgeBaseListProps> = ({
  articles,
  total,
  page,
  pageSize,
  onPageChange,
  onArticleClick,
  isLoading,
  error,
}) => {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" py={6}>
        <CircularProgress />
      </Box>
    )
  }

  if (error) {
    return <Alert severity="error" sx={{ my: 2 }}>{error}</Alert>
  }

  if (articles.length === 0) {
    return (
      <Box
        display="flex"
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
        py={8}
        sx={{ opacity: 0.6 }}
      >
        <ArticleIcon sx={{ fontSize: 64, mb: 2, color: 'text.disabled' }} />
        <Typography variant="h6" color="text.secondary">
          No articles found
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Try adjusting your search or filters, or create a new article.
        </Typography>
      </Box>
    )
  }

  return (
    <Box>
      <Stack spacing={1.5}>
        {articles.map((article) => (
          <KnowledgeBaseArticleCard
            key={article.id}
            article={article}
            onClick={onArticleClick}
          />
        ))}
      </Stack>

      {pageCount > 1 && (
        <Box display="flex" justifyContent="center" mt={3}>
          <Pagination
            count={pageCount}
            page={page}
            onChange={(_, p) => onPageChange(p)}
            color="primary"
          />
        </Box>
      )}

      <Typography variant="caption" color="text.secondary" display="block" textAlign="center" mt={1}>
        {total} article{total !== 1 ? 's' : ''}
      </Typography>
    </Box>
  )
}

export default KnowledgeBaseList
