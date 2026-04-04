import React, { useState } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  Box,
  Typography,
  TextField,
  Button,
  IconButton,
  Divider,
} from '@mui/material'
import { useTheme as useMuiTheme } from '@mui/material/styles'
import CloseIcon from '@mui/icons-material/Close'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import LinkIcon from '@mui/icons-material/Link'
import { BUILTIN_WALLPAPERS, type WallpaperOption } from '../hooks/useWallpaper'

interface WallpaperPickerProps {
  open: boolean
  onClose: () => void
  currentId: string
  customUrl?: string
  onSelect: (id: string, customUrl?: string) => void
}

const SWATCH_SIZE = 72

const WallpaperPicker: React.FC<WallpaperPickerProps> = ({
  open,
  onClose,
  currentId,
  customUrl: currentCustomUrl,
  onSelect,
}) => {
  const theme = useMuiTheme()
  const [url, setUrl] = useState(currentCustomUrl ?? '')

  const lightWallpapers = BUILTIN_WALLPAPERS.filter((w) =>
    ['default-light', 'sunrise', 'mint', 'lavender', 'peach', 'sky'].includes(w.id),
  )
  const darkWallpapers = BUILTIN_WALLPAPERS.filter((w) =>
    ['default-dark', 'midnight', 'charcoal', 'forest', 'ember', 'aurora'].includes(w.id),
  )
  const solidWallpapers = BUILTIN_WALLPAPERS.filter((w) => w.id.startsWith('solid-'))

  const handleSelect = (wp: WallpaperOption) => {
    onSelect(wp.id)
    onClose()
  }

  const handleCustomUrl = () => {
    const trimmed = url.trim()
    if (trimmed) {
      onSelect('custom', trimmed)
      onClose()
    }
  }

  const renderGroup = (label: string, items: WallpaperOption[]) => (
    <Box sx={{ mb: 2 }}>
      <Typography variant="caption" fontWeight={700} sx={{ mb: 1, display: 'block', opacity: 0.6 }}>
        {label}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {items.map((wp) => (
          <Box
            key={wp.id}
            onClick={() => handleSelect(wp)}
            sx={{
              width: SWATCH_SIZE,
              height: SWATCH_SIZE,
              borderRadius: 1.5,
              background: wp.swatch,
              cursor: 'pointer',
              border: '2px solid',
              borderColor: currentId === wp.id ? 'primary.main' : 'transparent',
              position: 'relative',
              transition: 'border-color 0.15s, transform 0.15s',
              '&:hover': {
                transform: 'scale(1.05)',
                borderColor: currentId === wp.id ? 'primary.main' : theme.palette.divider,
              },
            }}
          >
            {currentId === wp.id && (
              <CheckCircleIcon
                sx={{
                  position: 'absolute',
                  bottom: 2,
                  right: 2,
                  fontSize: 18,
                  color: 'primary.main',
                  backgroundColor: 'background.paper',
                  borderRadius: '50%',
                }}
              />
            )}
            <Typography
              variant="caption"
              sx={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                textAlign: 'center',
                fontSize: '0.55rem',
                color: '#fff',
                textShadow: '0 1px 3px rgba(0,0,0,0.7)',
                px: 0.25,
                pb: 0.25,
                lineHeight: 1.2,
              }}
            >
              {wp.label}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  )

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        Choose Wallpaper
        <IconButton size="small" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        {renderGroup('LIGHT', lightWallpapers)}
        {renderGroup('DARK', darkWallpapers)}
        {renderGroup('SOLID', solidWallpapers)}

        <Divider sx={{ my: 2 }} />

        <Typography variant="caption" fontWeight={700} sx={{ mb: 1, display: 'block', opacity: 0.6 }}>
          CUSTOM IMAGE URL
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
          <TextField
            size="small"
            fullWidth
            placeholder="https://example.com/wallpaper.jpg"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            InputProps={{ startAdornment: <LinkIcon sx={{ mr: 1, opacity: 0.5, fontSize: 18 }} /> }}
          />
          <Button
            variant="contained"
            size="small"
            onClick={handleCustomUrl}
            disabled={!url.trim()}
            sx={{ whiteSpace: 'nowrap' }}
          >
            Apply
          </Button>
        </Box>
        {currentId === 'custom' && currentCustomUrl && (
          <Box
            sx={{
              mt: 1.5,
              height: 80,
              borderRadius: 1.5,
              backgroundImage: `url(${currentCustomUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              border: '2px solid',
              borderColor: 'primary.main',
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

export default WallpaperPicker
