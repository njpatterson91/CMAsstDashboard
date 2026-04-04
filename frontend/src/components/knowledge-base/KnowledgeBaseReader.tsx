import React from 'react'
import { Box, Typography, Divider, Chip, Stack, useTheme } from '@mui/material'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism'
import type { KBArticle } from '../../types'
import { formatDateAbsolute } from '../../utils/dateUtils'

interface KnowledgeBaseReaderProps {
  article: KBArticle
}

const KnowledgeBaseReader: React.FC<KnowledgeBaseReaderProps> = ({ article }) => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const codeStyle = isDark ? oneDark : oneLight

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        {article.title}
      </Typography>

      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center" sx={{ mb: 1 }}>
        {article.category && (
          <Chip label={article.category.name} size="small" color="primary" variant="outlined" />
        )}
        {article.tags.map((tag) => (
          <Chip key={tag.id} label={tag.name} size="small" />
        ))}
      </Stack>

      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <Typography variant="caption" color="text.secondary">
          {article.created_by?.full_name || article.created_by?.email || 'Unknown author'}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Updated {formatDateAbsolute(article.updated_at)}
        </Typography>
        {article.view_count > 0 && (
          <Typography variant="caption" color="text.secondary">
            {article.view_count} view{article.view_count !== 1 ? 's' : ''}
          </Typography>
        )}
      </Stack>

      {article.summary && (
        <Typography
          variant="subtitle1"
          color="text.secondary"
          sx={{ mb: 2, fontStyle: 'italic' }}
        >
          {article.summary}
        </Typography>
      )}

      <Divider sx={{ mb: 3 }} />

      <Box
        sx={{
          '& h1, & h2, & h3, & h4, & h5, & h6': {
            mt: 3,
            mb: 1.5,
            fontWeight: 600,
            scrollMarginTop: '80px',
          },
          '& h1': { ...theme.typography.h4 },
          '& h2': { ...theme.typography.h5 },
          '& h3': { ...theme.typography.h6 },
          '& p': { ...theme.typography.body1, mb: 2, lineHeight: 1.7 },
          '& ul, & ol': { pl: 3, mb: 2 },
          '& li': { ...theme.typography.body1, mb: 0.5 },
          '& blockquote': {
            borderLeft: 4,
            borderColor: 'primary.main',
            pl: 2,
            py: 0.5,
            my: 2,
            bgcolor: isDark ? 'grey.900' : 'grey.50',
            borderRadius: 1,
          },
          '& a': { color: 'primary.main', textDecoration: 'underline' },
          '& img': { maxWidth: '100%', borderRadius: 1 },
          '& table': {
            width: '100%',
            borderCollapse: 'collapse',
            my: 2,
            '& th, & td': {
              border: 1,
              borderColor: 'divider',
              px: 1.5,
              py: 1,
              ...theme.typography.body2,
            },
            '& th': {
              bgcolor: isDark ? 'grey.800' : 'grey.100',
              fontWeight: 600,
            },
          },
          '& hr': { my: 3, borderColor: 'divider' },
          '& code:not(pre code)': {
            bgcolor: isDark ? 'grey.800' : 'grey.100',
            px: 0.75,
            py: 0.25,
            borderRadius: 0.5,
            fontSize: '0.875em',
            fontFamily: 'monospace',
          },
        }}
      >
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            code({ className, children, ...props }) {
              const match = /language-(\w+)/.exec(className || '')
              const codeString = String(children).replace(/\n$/, '')

              if (match) {
                return (
                  <SyntaxHighlighter
                    style={codeStyle}
                    language={match[1]}
                    PreTag="div"
                    customStyle={{ borderRadius: 8, margin: '16px 0', fontSize: '0.875rem' }}
                  >
                    {codeString}
                  </SyntaxHighlighter>
                )
              }

              return (
                <code className={className} {...props}>
                  {children}
                </code>
              )
            },
            // Add anchor IDs to headings
            h1: ({ children, ...props }) => {
              const id = String(children).toLowerCase().replace(/[^\w]+/g, '-')
              return <h1 id={id} {...props}>{children}</h1>
            },
            h2: ({ children, ...props }) => {
              const id = String(children).toLowerCase().replace(/[^\w]+/g, '-')
              return <h2 id={id} {...props}>{children}</h2>
            },
            h3: ({ children, ...props }) => {
              const id = String(children).toLowerCase().replace(/[^\w]+/g, '-')
              return <h3 id={id} {...props}>{children}</h3>
            },
          }}
        >
          {article.content}
        </ReactMarkdown>
      </Box>
    </Box>
  )
}

export default KnowledgeBaseReader
