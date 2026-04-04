import React, { useContext } from 'react'
import {
  Box,
  Button,
  Paper,
  CircularProgress,
  Alert,
  Stack,
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import { useKBArticle } from '../hooks/queries'
import { AuthContext } from '../context/AuthContext'
import { useTabContext } from '../context/TabContext'
import { KnowledgeBaseReader } from '../components/knowledge-base'

interface KnowledgeBaseArticleViewProps {
  id?: string
  slug?: string
}

const KnowledgeBaseArticleView: React.FC<KnowledgeBaseArticleViewProps> = ({ id, slug }) => {
  const identifier = slug || String(id || '')
  const authContext = useContext(AuthContext)
  const { openTab } = useTabContext()
  const isAdmin = authContext?.user?.role === 'admin'


  const { data: article, isLoading, error } = useKBArticle(identifier)

  const handleEdit = () => {
    if (article) {
      openTab({
        id: `kb-article-edit-${article.id}`,
        label: `Edit: ${article.title.slice(0, 25)}…`,
        componentKey: 'kb-article-editor',
        params: { id: String(article.id) },
      })
    }
  }

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress />
      </Box>
    )
  }

  if (error || !article) {
    return (
      <Box sx={{ p: 3, maxWidth: 900, mx: 'auto' }}>
        <Alert severity="error">Article not found or failed to load.</Alert>
      </Box>
    )
  }

  return (
    <Box sx={{ p: 3, maxWidth: 900, mx: 'auto' }}>
      {isAdmin && (
        <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
          <Button size="small" startIcon={<EditIcon />} onClick={handleEdit}>
            Edit
          </Button>
        </Stack>
      )}

      <Paper sx={{ p: { xs: 2, md: 4 } }}>
        <KnowledgeBaseReader article={article} />
      </Paper>
    </Box>
  )
}

export default KnowledgeBaseArticleView
