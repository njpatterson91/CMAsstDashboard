import React, { useState } from 'react'
import {
  Drawer, Box, Typography, IconButton, TextField,
  CircularProgress,
} from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import SendIcon from '@mui/icons-material/Send'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline'
import { useCellComments } from '../../hooks/queries/useSpreadsheets'
import {
  useCreateComment, useDeleteComment,
} from '../../hooks/mutations/useSpreadsheetMutations'
import { formatDate } from '../../utils/dateUtils'

const COMMENT_COLORS = ['#0073ea', '#00c875', '#e2445c', '#fdab3d', '#a25ddc', '#579bfc']
const getCommentColor = (userId: number) => COMMENT_COLORS[Math.abs(userId) % COMMENT_COLORS.length]

interface CommentPanelProps {
  open: boolean
  onClose: () => void
  sheetId: number
  cellId: number | null
  cellLabel?: string
}

const CommentPanel: React.FC<CommentPanelProps> = ({
  open, onClose, sheetId, cellId, cellLabel,
}) => {
  const { data: comments = [], isLoading } = useCellComments(
    sheetId,
    cellId ?? 0,
  )
  const createComment = useCreateComment(sheetId)
  const deleteComment = useDeleteComment(sheetId)

  const [newComment, setNewComment] = useState('')

  const handleSubmit = () => {
    if (!newComment.trim() || !cellId) return
    createComment.mutate(
      { cellId, content: newComment.trim() },
      { onSuccess: () => setNewComment('') },
    )
  }

  const handleDelete = (commentId: number) => {
    if (!cellId) return
    deleteComment.mutate(commentId)
  }

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: 380,
          maxWidth: '90vw',
          borderLeft: '1px solid #e6e9ef',
          boxShadow: '-4px 0 16px rgba(0,0,0,0.06)',
        },
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: '#fafafa' }}>
        {/* Header */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            px: 2.5,
            py: 2,
            bgcolor: '#fff',
            borderBottom: '1px solid #e6e9ef',
          }}
        >
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#323338' }}>
              Comments
            </Typography>
            {cellLabel && (
              <Typography sx={{ fontSize: 12, color: '#676879', mt: 0.25 }}>
                {cellLabel}
              </Typography>
            )}
          </Box>
          <IconButton size="small" onClick={onClose} sx={{ color: '#676879' }} aria-label="Close comments">
            <CloseIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Box>

        {/* Comments list */}
        <Box sx={{ flex: 1, overflow: 'auto', px: 2, py: 2 }}>
          {!cellId ? (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <ChatBubbleOutlineIcon sx={{ fontSize: 36, color: '#c5c7d0', mb: 1.5 }} />
              <Typography sx={{ fontSize: 14, color: '#676879' }}>
                Select a cell to view comments
              </Typography>
            </Box>
          ) : isLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
              <CircularProgress size={24} sx={{ color: '#0073ea' }} />
            </Box>
          ) : comments.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <ChatBubbleOutlineIcon sx={{ fontSize: 36, color: '#c5c7d0', mb: 1.5 }} />
              <Typography sx={{ fontSize: 14, color: '#676879' }}>
                No comments yet
              </Typography>
              <Typography sx={{ fontSize: 12, color: '#c5c7d0', mt: 0.5 }}>
                Be the first to comment on this cell
              </Typography>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {comments.map(comment => {
                const avatarColor = getCommentColor(comment.user_id)
                const initial = (comment.user_name || `U${comment.user_id}`).charAt(0).toUpperCase()
                return (
                  <Box
                    key={comment.id}
                    sx={{
                      bgcolor: '#fff',
                      borderRadius: '10px',
                      px: 2,
                      py: 1.5,
                      border: '1px solid #e6e9ef',
                      transition: 'box-shadow 0.15s',
                      '&:hover': { boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
                      '&:hover .comment-delete': { opacity: 1 },
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
                      <Box
                        sx={{
                          width: 26,
                          height: 26,
                          borderRadius: '50%',
                          bgcolor: avatarColor,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Typography sx={{ color: '#fff', fontSize: 11, fontWeight: 700 }}>
                          {initial}
                        </Typography>
                      </Box>
                      <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#323338', flex: 1 }}>
                        {comment.user_name || `User ${comment.user_id}`}
                      </Typography>
                      <Typography sx={{ fontSize: 11, color: '#c5c7d0' }}>
                        {formatDate(comment.created_at)}
                      </Typography>
                      <IconButton
                        className="comment-delete"
                        size="small"
                        onClick={() => handleDelete(comment.id)}
                        aria-label="Delete comment"
                        sx={{ opacity: 0, transition: 'opacity 0.15s', color: '#c5c7d0', '&:hover': { color: '#e2445c' }, p: 0.25 }}
                      >
                        <DeleteOutlineIcon sx={{ fontSize: 14 }} />
                      </IconButton>
                    </Box>
                    <Typography sx={{ fontSize: 13, color: '#323338', lineHeight: 1.5, whiteSpace: 'pre-wrap', pl: 4.5 }}>
                      {comment.content}
                    </Typography>
                  </Box>
                )
              })}
            </Box>
          )}
        </Box>

        {/* New comment input */}
        {cellId && (
          <Box sx={{ px: 2, py: 2, bgcolor: '#fff', borderTop: '1px solid #e6e9ef' }}>
            <Box
              sx={{
                display: 'flex',
                gap: 1,
                alignItems: 'flex-end',
              }}
            >
              <TextField
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                placeholder="Write a comment..."
                size="small"
                fullWidth
                multiline
                maxRows={4}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSubmit()
                  }
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '8px',
                    fontSize: 13,
                  },
                }}
              />
              <IconButton
                onClick={handleSubmit}
                disabled={!newComment.trim() || createComment.isPending}
                aria-label="Submit comment"
                sx={{
                  bgcolor: '#0073ea',
                  color: '#fff',
                  width: 34,
                  height: 34,
                  borderRadius: '8px',
                  '&:hover': { bgcolor: '#0060c2' },
                  '&.Mui-disabled': { bgcolor: '#e6e9ef', color: '#c5c7d0' },
                }}
              >
                <SendIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Box>
          </Box>
        )}
      </Box>
    </Drawer>
  )
}

export default CommentPanel
