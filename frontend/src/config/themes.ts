import { type ThemeOptions } from '@mui/material/styles'

export interface AppThemeDefinition {
  id: string
  label: string
  /** Small swatch color shown in picker */
  swatch: string
  /** MUI palette mode */
  mode: 'light' | 'dark'
  palette: NonNullable<ThemeOptions['palette']>
}

const BASE_TYPOGRAPHY: ThemeOptions['typography'] = {
  fontFamily: [
    '-apple-system',
    'BlinkMacSystemFont',
    '"Segoe UI"',
    'Roboto',
    '"Helvetica Neue"',
    'Arial',
    'sans-serif',
  ].join(','),
}

export { BASE_TYPOGRAPHY }

// ── Theme palette definitions ───────────────────────────────

export const appThemes: AppThemeDefinition[] = [
  // ─── Light themes ─────────────────────────────────────────
  {
    id: 'light',
    label: 'Light',
    swatch: '#1976d2',
    mode: 'light',
    palette: {
      mode: 'light',
      primary: { main: '#1976d2', light: '#42a5f5', dark: '#1565c0' },
      secondary: { main: '#dc004e' },
      background: { default: '#fafafa', paper: '#ffffff' },
    },
  },
  {
    id: 'solarized-light',
    label: 'Solarized Light',
    swatch: '#268bd2',
    mode: 'light',
    palette: {
      mode: 'light',
      primary: { main: '#268bd2' },
      secondary: { main: '#d33682' },
      background: { default: '#fdf6e3', paper: '#eee8d5' },
      text: { primary: '#586e75', secondary: '#657b83' },
    },
  },
  {
    id: 'rose-pine-dawn',
    label: 'Rosé Pine Dawn',
    swatch: '#b4637a',
    mode: 'light',
    palette: {
      mode: 'light',
      primary: { main: '#b4637a' },
      secondary: { main: '#907aa9' },
      background: { default: '#faf4ed', paper: '#fffaf3' },
      text: { primary: '#575279', secondary: '#797593' },
    },
  },
  {
    id: 'sakura',
    label: 'Sakura',
    swatch: '#e91e90',
    mode: 'light',
    palette: {
      mode: 'light',
      primary: { main: '#e91e90' },
      secondary: { main: '#ab47bc' },
      background: { default: '#fff0f6', paper: '#ffffff' },
      text: { primary: '#4a1942', secondary: '#7b3f6e' },
    },
  },
  {
    id: 'ocean-breeze',
    label: 'Ocean Breeze',
    swatch: '#00897b',
    mode: 'light',
    palette: {
      mode: 'light',
      primary: { main: '#00897b' },
      secondary: { main: '#0288d1' },
      background: { default: '#e0f7fa', paper: '#ffffff' },
      text: { primary: '#263238', secondary: '#546e7a' },
    },
  },

  // ─── Dark themes ──────────────────────────────────────────
  {
    id: 'dark',
    label: 'Dark',
    swatch: '#90caf9',
    mode: 'dark',
    palette: {
      mode: 'dark',
      primary: { main: '#90caf9', light: '#e3f2fd', dark: '#42a5f5' },
      secondary: { main: '#f48fb1' },
      background: { default: '#121212', paper: '#1e1e1e' },
    },
  },
  {
    id: 'dracula',
    label: 'Dracula',
    swatch: '#bd93f9',
    mode: 'dark',
    palette: {
      mode: 'dark',
      primary: { main: '#bd93f9' },
      secondary: { main: '#ff79c6' },
      background: { default: '#282a36', paper: '#44475a' },
      text: { primary: '#f8f8f2', secondary: '#6272a4' },
      error: { main: '#ff5555' },
      warning: { main: '#f1fa8c' },
      success: { main: '#50fa7b' },
      info: { main: '#8be9fd' },
    },
  },
  {
    id: 'nord',
    label: 'Nord',
    swatch: '#88c0d0',
    mode: 'dark',
    palette: {
      mode: 'dark',
      primary: { main: '#88c0d0' },
      secondary: { main: '#b48ead' },
      background: { default: '#2e3440', paper: '#3b4252' },
      text: { primary: '#eceff4', secondary: '#d8dee9' },
      error: { main: '#bf616a' },
      warning: { main: '#ebcb8b' },
      success: { main: '#a3be8c' },
      info: { main: '#81a1c1' },
    },
  },
  {
    id: 'solarized-dark',
    label: 'Solarized Dark',
    swatch: '#268bd2',
    mode: 'dark',
    palette: {
      mode: 'dark',
      primary: { main: '#268bd2' },
      secondary: { main: '#d33682' },
      background: { default: '#002b36', paper: '#073642' },
      text: { primary: '#839496', secondary: '#586e75' },
      error: { main: '#dc322f' },
      warning: { main: '#b58900' },
      success: { main: '#859900' },
    },
  },
  {
    id: 'monokai',
    label: 'Monokai',
    swatch: '#a6e22e',
    mode: 'dark',
    palette: {
      mode: 'dark',
      primary: { main: '#a6e22e' },
      secondary: { main: '#f92672' },
      background: { default: '#272822', paper: '#3e3d32' },
      text: { primary: '#f8f8f2', secondary: '#75715e' },
      error: { main: '#f92672' },
      warning: { main: '#e6db74' },
      success: { main: '#a6e22e' },
      info: { main: '#66d9ef' },
    },
  },
  {
    id: 'catppuccin-mocha',
    label: 'Catppuccin Mocha',
    swatch: '#cba6f7',
    mode: 'dark',
    palette: {
      mode: 'dark',
      primary: { main: '#cba6f7' },
      secondary: { main: '#f5c2e7' },
      background: { default: '#1e1e2e', paper: '#313244' },
      text: { primary: '#cdd6f4', secondary: '#a6adc8' },
      error: { main: '#f38ba8' },
      warning: { main: '#f9e2af' },
      success: { main: '#a6e3a1' },
      info: { main: '#89b4fa' },
    },
  },
  {
    id: 'tokyo-night',
    label: 'Tokyo Night',
    swatch: '#7aa2f7',
    mode: 'dark',
    palette: {
      mode: 'dark',
      primary: { main: '#7aa2f7' },
      secondary: { main: '#bb9af7' },
      background: { default: '#1a1b26', paper: '#24283b' },
      text: { primary: '#c0caf5', secondary: '#565f89' },
      error: { main: '#f7768e' },
      warning: { main: '#e0af68' },
      success: { main: '#9ece6a' },
      info: { main: '#7dcfff' },
    },
  },
  // ─── High-contrast themes (WCAG AAA 7:1) ────────────────────
  {
    id: 'high-contrast-light',
    label: 'High Contrast Light',
    swatch: '#0050A0',
    mode: 'light',
    palette: {
      mode: 'light',
      primary: { main: '#0050A0' },
      secondary: { main: '#6B0087' },
      background: { default: '#FFFFFF', paper: '#FFFFFF' },
      text: { primary: '#000000', secondary: '#1A1A1A' },
      error: { main: '#B30000' },
      warning: { main: '#7A5900' },
      success: { main: '#006B2B' },
      info: { main: '#004C8C' },
    },
  },
  {
    id: 'high-contrast-dark',
    label: 'High Contrast Dark',
    swatch: '#00E5FF',
    mode: 'dark',
    palette: {
      mode: 'dark',
      primary: { main: '#66D9FF' },
      secondary: { main: '#FFD54F' },
      background: { default: '#000000', paper: '#0A0A0A' },
      text: { primary: '#FFFFFF', secondary: '#E0E0E0' },
      error: { main: '#FF6B6B' },
      warning: { main: '#FFD54F' },
      success: { main: '#69F0AE' },
      info: { main: '#40C4FF' },
    },
  },
]

export const DEFAULT_THEME_ID = 'light'

export function getThemeById(id: string): AppThemeDefinition {
  return appThemes.find((t) => t.id === id) ?? appThemes[0]
}
