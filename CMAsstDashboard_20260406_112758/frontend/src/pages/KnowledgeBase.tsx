import React, { useState, useCallback, useContext } from 'react'
import {
  Box,
  Typography,
  Button,
  Paper,
  Stack,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import { useKBArticles, useKBCategories, useKBTags } from '../hooks/queries'
import { AuthContext } from '../context/AuthContext'
import { useTabContext } from '../context/TabContext'
import {
  KnowledgeBaseSearchBar,
  KnowledgeBaseFilters,
  KnowledgeBaseList,
} from '../components/knowledge-base'
import type { KBArticleListItem } from '../types'

const PAGE_SIZE = 20

const KnowledgeBase: React.FC = () => {
  const authContext = useContext(AuthContext)
  const { openTab } = useTabContext()
  const isAdmin = authContext?.user?.role === 'admin'

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [tagId, setTagId] = useState('')
  const [page, setPage] = useState(1)

  const queryParams: Record<string, string | number | boolean | undefined> = {
    search: search || undefined,
    status: status || undefined,
    category_id: categoryId ? Number(categoryId) : undefined,
    tag_id: tagId ? Number(tagId) : undefined,
    skip: (page - 1) * PAGE_SIZE,
    limit: PAGE_SIZE,
  }

  const { data, isLoading, error } = useKBArticles(queryParams)
  const { data: categories = [] } = useKBCategories()
  const { data: tags = [] } = useKBTags()

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value)
    setPage(1)
  }, [])

  const handleArticleClick = useCallback((article: KBArticleListItem) => {
    openTab({
      id: `kb-article-${article.slug}`,
      label: article.title.length > 30 ? article.title.slice(0, 30) + '…' : article.title,
      componentKey: 'kb-article-view',
      params: { slug: article.slug },
    })
  }, [openTab])

  const handleCreateArticle = useCallback(() => {
    openTab({
      id: 'kb-article-new',
      label: 'New Article',
      componentKey: 'kb-article-editor',
      params: {},
    })
  }, [openTab])

  return (
    <Box sx={{ p: 3, maxWidth: 1200, mx: 'auto' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={600}>
          Knowledge Base
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreateArticle}
        >
          New Article
        </Button>
      </Stack>

      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack spacing={2}>
          <KnowledgeBaseSearchBar value={search} onChange={handleSearchChange} />
          <KnowledgeBaseFilters
            status={status}
            onStatusChange={(v) => { setStatus(v); setPage(1) }}
            categoryId={categoryId}
            onCategoryChange={(v) => { setCategoryId(v); setPage(1) }}
            tagId={tagId}
            onTagChange={(v) => { setTagId(v); setPage(1) }}
            categories={categories}
            tags={tags}
            showAdminStatuses={isAdmin}
          />
        </Stack>
      </Paper>

      <KnowledgeBaseList
        articles={data?.items ?? []}
        total={data?.total ?? 0}
        page={page}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        onArticleClick={handleArticleClick}
        isLoading={isLoading}
        error={error ? String(error) : null}
      />
    </Box>
  )
}

export default KnowledgeBase
