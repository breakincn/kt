import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

export type ThemeMode = 'light' | 'dark'

/**
 * 主题持久化用的 localStorage key。
 * 注意：index.html 的首屏内联脚本也读取同一个 key，两处需保持一致。
 */
export const THEME_STORAGE_KEY = 'ktjw-admin-theme'

type ThemeContextValue = {
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'light',
  setMode: () => undefined,
  toggleTheme: () => undefined
})

function readStoredMode(): ThemeMode | null {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    // 隐私模式等场景 localStorage 不可用
    return null
  }
}

function systemPrefersDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches
}

/** 初始主题：用户上次手动选择 > 系统偏好 > 浅色 */
function readInitialMode(): ThemeMode {
  return readStoredMode() || (systemPrefersDark() ? 'dark' : 'light')
}

/** 同步到 <html>：data-theme 供 CSS 变量使用，color-scheme 让滚动条、原生控件跟随深浅色 */
function applyModeToDocument(mode: ThemeMode) {
  const root = document.documentElement
  root.dataset.theme = mode
  root.style.colorScheme = mode
}

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [mode, setModeState] = useState<ThemeMode>(readInitialMode)

  useEffect(() => {
    applyModeToDocument(mode)
  }, [mode])

  // 用户没有手动选过主题时，跟随系统深浅色变化
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (event: MediaQueryListEvent) => {
      if (!readStoredMode()) setModeState(event.matches ? 'dark' : 'light')
    }
    media.addEventListener?.('change', onChange)
    return () => media.removeEventListener?.('change', onChange)
  }, [])

  const setMode = useCallback((next: ThemeMode) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // 存不了就只在本次会话生效
    }
    setModeState(next)
  }, [])

  const toggleTheme = useCallback(() => {
    setMode(mode === 'dark' ? 'light' : 'dark')
  }, [mode, setMode])

  const value = useMemo(() => ({ mode, setMode, toggleTheme }), [mode, setMode, toggleTheme])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useThemeMode(): ThemeContextValue {
  return useContext(ThemeContext)
}
