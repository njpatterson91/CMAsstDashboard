import React from 'react'
import {
  Card,
  CardActionArea,
  CardContent,
  Typography,
  Chip,
  Stack,
  Box,
} from '@mui/material'
import PushPinIcon from '@mui/icons-material/PushPin'
import VisibilityIcon from '@mui/icons-material/Visibility'
import type { KBArticleListItem } from '../../types'
import { formatDateAbsolute } from '../../utils/dateUtils'

interface KnowledgeBaseArticleCardProps {
  article: KBArticleListItem
  onClick: (article: KBArticleListItem) => void
}

const statusColor: Record<string, 'success' | 'warning' | 'default'> = {
  published: 'success',
  draft: 'warning',
  archived: 'default',
}

const KnowledgeBaseArticleCard: React.FC<KnowledgeBaseArticleCardProps> = ({
  article,
  onClick,
}) => {
  return (
    <Card
      variant="outlined"
      sx={{
        transition: 'box-shadow 0.2s, transform 0.2s',
        '&:hover': { boxShadow: 4, transform: 'translateY(-2px)' },
      }}
    >
      <CardActionArea onClick={() => onClick(article)}>
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 0.5 }}>
                {article.is_pinned && <PushPinIcon fontSize="small" color="primary" />}
                <Typography variant="subtitle1" fontWeight={600} noWrap>
                  {article.title}
                </Typography>
              </Stack>

              {article.summary && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    mb: 1,
                  }}
                >
                  {article.summary}
                </Typography>
              )}

              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
                <Chip
                  label={article.status}
                  size="small"
                  color={statusColor[article.status] || 'default'}
                  variant="outlined"
                />
                {article.category && (
                  <Chip label={article.category.name} size="small" variant="outlined" />
                )}
                {article.tags.map((tag) => (
                  <Chip key={tag.id} label={tag.name} size="small" />
                ))}
              </Stack>
            </Box>

            <Stack alignItems="flex-end" spacing={0.5} sx={{ flexShrink: 0, ml: 1 }}>
              <Stack direction="row" alignItems="center" spacing={0.5}>
                <VisibilityIcon sx={{ fontSize: 14, color: 'text.disabled' }} />
                <Typography variant="caption" color="text.secondary">
                  {article.view_count}
                </Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary" noWrap>
                {formatDateAbsolute(article.updated_at)}
              </Typography>
              {article.created_by && (
                <Typography variant="caption" color="text.secondary" noWrap>
                  {article.created_by.full_name || article.created_by.email}
                </Typography>
              )}
            </Stack>
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  )
}

export default KnowledgeBaseArticleCard
