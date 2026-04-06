import React, { useState } from 'react'
import { Popover, Box, Typography, Chip, Avatar } from '@mui/material'
import type { Youth } from '../../types'
import { formatDateAbsolute } from '../../utils/dateUtils'

interface YouthQuickPreviewProps {
  youth: Youth
  children: React.ReactElement
}

const YouthQuickPreview: React.FC<YouthQuickPreviewProps> = ({ youth, children }) => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)

  const handleOpen = (e: React.MouseEvent<HTMLElement>) => setAnchorEl(e.currentTarget)
  const handleClose = () => setAnchorEl(null)

  const open = Boolean(anchorEl)

  return (
    <>
      {React.cloneElement(children, {
        onMouseEnter: handleOpen,
        onMouseLeave: handleClose,
        style: { ...children.props.style, cursor: 'pointer' },
      })}
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        disableRestoreFocus
        sx={{ pointerEvents: 'none' }}
      >
        <Box sx={{ p: 2, maxWidth: 280, pointerEvents: 'auto' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
            <Avatar sx={{ width: 40, height: 40, bgcolor: 'primary.main' }}>
              {youth.first_name?.[0]}{youth.last_name?.[0]}
            </Avatar>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, lineHeight: 1.2 }}>
                {youth.first_name} {youth.last_name}
              </Typography>
              {youth.current_phase && (
                <Chip label={youth.current_phase} size="small" color="primary" variant="outlined" sx={{ mt: 0.5 }} />
              )}
            </Box>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            {youth.date_of_birth && (
              <Typography variant="body2" color="text.secondary">
                DOB: {formatDateAbsolute(youth.date_of_birth)}
              </Typography>
            )}
            {youth.date_of_arrival && (
              <Typography variant="body2" color="text.secondary">
                Arrived: {formatDateAbsolute(youth.date_of_arrival)}
              </Typography>
            )}
            {youth.security_level && (
              <Typography variant="body2" color="text.secondary">
                Security: {youth.security_level}
              </Typography>
            )}
            {youth.points !== undefined && (
              <Typography variant="body2" color="text.secondary">
                Points: {youth.points}
              </Typography>
            )}
          </Box>
        </Box>
      </Popover>
    </>
  )
}

export default YouthQuickPreview
