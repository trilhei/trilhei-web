import { createContext, useContext } from 'react'
import type { ThemeId } from '../theme/theme'

export type ThemeValue = { tema: ThemeId; mudarTema: (tema: ThemeId) => void }

export const TemaContext = createContext<ThemeValue | null>(null)

export function useTema() {
  const context = useContext(TemaContext)
  if (context === null) throw new Error('useTheme must be used inside <ThemeProvider>')
  return context
}
