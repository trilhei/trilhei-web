import { createContext, useContext } from 'react'
import type { ThemeId } from './colorThemes'

export type ThemeValue = { theme: ThemeId; changeTheme: (theme: ThemeId) => void }

export const ThemeContext = createContext<ThemeValue | null>(null)

export function useTheme() {
  const context = useContext(ThemeContext)
  if (context === null) throw new Error('useTheme must be used inside <ThemeProvider>')
  return context
}
