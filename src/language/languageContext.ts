import { createContext, useContext } from 'react'
import type { Texts } from './en'
import type { Language } from './languages'

export type LanguageValue = {
  language: Language
  t: Texts
  // Para as funções de `lib/dates.ts`
  locale: string
  // A última escolha, que pode ainda estar chegando. O menu a marca na hora
  chosen: Language
  // O outro idioma não pôde ser baixado, e a tela continua no de antes
  failed: boolean
  changeLanguage: (language: Language) => void
}

export const LanguageContext = createContext<LanguageValue | null>(null)

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (context === null) throw new Error('useLanguage must be used inside <LanguageProvider>')
  return context
}
