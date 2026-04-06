import { useState, useEffect, useContext, useCallback } from 'react'
import { AuthContext } from '../context/AuthContext'

export interface WallpaperOption {
  id: string
  label: string
  /** CSS value for `background` shorthand */
  css: string
  /** Thumbnail swatch (small preview) — can be same as css or simplified */
  swatch: string
}

export const BUILTIN_WALLPAPERS: WallpaperOption[] = [
  // ─── Gradients (light) ────────────────────────────────
  {
    id: 'default-light',
    label: 'Calm Blue',
    css: 'linear-gradient(145deg, #e3f2fd 0%, #bbdefb 40%, #90caf9 100%)',
    swatch: 'linear-gradient(135deg, #e3f2fd, #90caf9)',
  },
  {
    id: 'sunrise',
    label: 'Sunrise',
    css: 'linear-gradient(145deg, #fff3e0 0%, #ffe0b2 40%, #ffcc80 100%)',
    swatch: 'linear-gradient(135deg, #fff3e0, #ffcc80)',
  },
  {
    id: 'mint',
    label: 'Mint',
    css: 'linear-gradient(145deg, #e8f5e9 0%, #c8e6c9 40%, #a5d6a7 100%)',
    swatch: 'linear-gradient(135deg, #e8f5e9, #a5d6a7)',
  },
  {
    id: 'lavender',
    label: 'Lavender',
    css: 'linear-gradient(145deg, #f3e5f5 0%, #e1bee7 40%, #ce93d8 100%)',
    swatch: 'linear-gradient(135deg, #f3e5f5, #ce93d8)',
  },
  {
    id: 'peach',
    label: 'Peach',
    css: 'linear-gradient(145deg, #fce4ec 0%, #f8bbd0 40%, #f48fb1 100%)',
    swatch: 'linear-gradient(135deg, #fce4ec, #f48fb1)',
  },
  {
    id: 'sky',
    label: 'Sky',
    css: 'linear-gradient(180deg, #87ceeb 0%, #b0e0e6 50%, #e0f7fa 100%)',
    swatch: 'linear-gradient(135deg, #87ceeb, #e0f7fa)',
  },
  // ─── Gradients (dark) ─────────────────────────────────
  {
    id: 'default-dark',
    label: 'Deep Ocean',
    css: 'linear-gradient(145deg, #0d1b2a 0%, #1b2838 40%, #1a3a4a 100%)',
    swatch: 'linear-gradient(135deg, #0d1b2a, #1a3a4a)',
  },
  {
    id: 'midnight',
    label: 'Midnight',
    css: 'linear-gradient(145deg, #0a0a1a 0%, #1a1a3e 40%, #2d1b69 100%)',
    swatch: 'linear-gradient(135deg, #0a0a1a, #2d1b69)',
  },
  {
    id: 'charcoal',
    label: 'Charcoal',
    css: 'linear-gradient(145deg, #1a1a1a 0%, #2d2d2d 40%, #3d3d3d 100%)',
    swatch: 'linear-gradient(135deg, #1a1a1a, #3d3d3d)',
  },
  {
    id: 'forest',
    label: 'Dark Forest',
    css: 'linear-gradient(145deg, #0d1f0d 0%, #1b3a1b 40%, #2d4a2d 100%)',
    swatch: 'linear-gradient(135deg, #0d1f0d, #2d4a2d)',
  },
  {
    id: 'ember',
    label: 'Ember',
    css: 'linear-gradient(145deg, #1a0a0a 0%, #3d1515 40%, #5c1a1a 100%)',
    swatch: 'linear-gradient(135deg, #1a0a0a, #5c1a1a)',
  },
  {
    id: 'aurora',
    label: 'Aurora',
    css: 'linear-gradient(145deg, #0d1b2a 0%, #1b4332 40%, #2d6a4f 70%, #172554 100%)',
    swatch: 'linear-gradient(135deg, #0d1b2a, #2d6a4f, #172554)',
  },
  // ─── Solid colors ─────────────────────────────────────
  {
    id: 'solid-teal',
    label: 'Teal',
    css: '#004d40',
    swatch: '#004d40',
  },
  {
    id: 'solid-navy',
    label: 'Navy',
    css: '#0d1b2a',
    swatch: '#0d1b2a',
  },
  {
    id: 'solid-slate',
    label: 'Slate',
    css: '#37474f',
    swatch: '#37474f',
  },
]

const STORAGE_PREFIX = 'wallpaper'

interface WallpaperState {
  /** ID of a builtin wallpaper, or 'custom' */
  id: string
  /** For custom wallpapers: the image URL */
  customUrl?: string
}

function storageKey(email: string): string {
  return `${STORAGE_PREFIX}:${email}`
}

function load(email: string): WallpaperState {
  try {
    const raw = localStorage.getItem(storageKey(email))
    return raw ? JSON.parse(raw) : { id: 'default-light' }
  } catch {
    return { id: 'default-light' }
  }
}

export function useWallpaper() {
  const authContext = useContext(AuthContext)
  const userEmail = authContext?.user?.email ?? ''

  const [state, setState] = useState<WallpaperState>(() => load(userEmail))

  // Reload when user changes
  useEffect(() => {
    setState(load(userEmail))
  }, [userEmail])

  // Persist
  useEffect(() => {
    if (userEmail) {
      localStorage.setItem(storageKey(userEmail), JSON.stringify(state))
    }
  }, [state, userEmail])

  const wallpaper = BUILTIN_WALLPAPERS.find((w) => w.id === state.id)

  const cssBackground = state.id === 'custom' && state.customUrl
    ? `url("${state.customUrl}") center/cover no-repeat`
    : wallpaper?.css ?? BUILTIN_WALLPAPERS[0].css

  const setWallpaper = useCallback((id: string, customUrl?: string) => {
    setState({ id, customUrl })
  }, [])

  return {
    wallpaperId: state.id,
    customUrl: state.customUrl,
    cssBackground,
    setWallpaper,
  }
}
