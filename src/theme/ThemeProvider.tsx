import { useCallback, useLayoutEffect, useMemo, useState } from 'react'
import { useOtherTab } from '../hooks/useOtherTab'
import { applyTheme, loadTheme, normalizeTheme, saveTheme } from './theme'
import { ThemeContext } from './themeContext'
import type { ProviderProps } from '../tasks/TasksContext'
import type { ThemeId } from './theme'

export function ThemeProvider({ storage = window.localStorage, children }: ProviderProps) {
  const [theme, setTheme] = useState(() => loadTheme(storage))

  const changeTheme = useCallback(
    (newItem: ThemeId) => {
      setTheme(newItem)
      saveTheme(storage, newItem)
    },
    [storage],
  )

  useOtherTab(storage, 'theme', (value) => setTheme(normalizeTheme(value)))
  useLayoutEffect(() => applyTheme(theme), [theme])

  const value = useMemo(() => ({ theme, changeTheme }), [theme, changeTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
