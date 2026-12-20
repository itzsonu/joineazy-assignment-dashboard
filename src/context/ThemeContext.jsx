import { useCallback, useEffect, useMemo, useState } from 'react'
import { STORAGE_KEYS, THEMES } from '@/utils/constants'
import { ThemeContext } from './themeContextValue.js'

function getInitialTheme() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS.THEME)
    if (stored === THEMES.DARK || stored === THEMES.LIGHT) {
      return stored
    }
    if (
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return THEMES.DARK
    }
  } catch {
    // Fallback cleanly to light theme.
  }
  return THEMES.LIGHT
}

function applyThemeToDocument(theme) {
  document.documentElement.setAttribute('data-theme', theme)
  document.documentElement.style.colorScheme = theme
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => getInitialTheme())

  useEffect(() => {
    applyThemeToDocument(theme)
    try {
      window.localStorage.setItem(STORAGE_KEYS.THEME, theme)
    } catch {
      // Ignore storage errors gracefully.
    }
  }, [theme])

  // Sync theme changes across open browser tabs.
  useEffect(() => {
    function handleStorage(event) {
      if (
        event.key === STORAGE_KEYS.THEME &&
        (event.newValue === THEMES.DARK || event.newValue === THEMES.LIGHT)
      ) {
        setThemeState(event.newValue)
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const setTheme = useCallback((next) => {
    if (next === THEMES.DARK || next === THEMES.LIGHT) {
      setThemeState(next)
    }
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((prev) =>
      prev === THEMES.DARK ? THEMES.LIGHT : THEMES.DARK,
    )
  }, [])

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === THEMES.DARK,
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
