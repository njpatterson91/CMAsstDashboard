import { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react'
import { appThemes, getThemeById, DEFAULT_THEME_ID, type AppThemeDefinition } from '../config/themes'

interface ThemeContextType {
  /** Currently active theme id */
  themeId: string
  /** Convenience: derived palette mode from the active theme */
  mode: 'light' | 'dark'
  /** Full theme definition */
  currentTheme: AppThemeDefinition
  /** All available themes */
  themes: AppThemeDefinition[]
  /** Set active theme by id */
  setThemeId: (id: string) => void
  /** Legacy toggle between the default light/dark pair */
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

const STORAGE_KEY = 'theme_id'

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [themeId, setThemeIdState] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    // Migrate old 'theme_mode' key
    if (!saved) {
      const legacy = localStorage.getItem('theme_mode')
      if (legacy === 'dark') return 'dark'
    }
    return saved ?? DEFAULT_THEME_ID
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, themeId)
  }, [themeId])

  const setThemeId = (id: string) => {
    if (getThemeById(id)) {
      setThemeIdState(id)
    }
  }

  const currentTheme = useMemo(() => getThemeById(themeId), [themeId])

  const toggleTheme = () => {
    setThemeIdState((prev) => {
      const cur = getThemeById(prev)
      return cur.mode === 'light' ? 'dark' : 'light'
    })
  }

  return (
    <ThemeContext.Provider
      value={{
        themeId,
        mode: currentTheme.mode,
        currentTheme,
        themes: appThemes,
        setThemeId,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider')
  }
  return context
}
