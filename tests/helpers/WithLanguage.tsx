import type { ReactNode } from 'react'
import { LanguageProvider } from '@/language/LanguageProvider'
import { en } from '@/language/en'
import { pt } from '@/language/pt'
import type { Language } from '@/language/languages'

const TEXTS = { en, pt }

type Props = { children: ReactNode; language?: Language; storage?: Storage }

export function WithLanguage({ children, language = 'en', storage }: Props) {
  return (
    <LanguageProvider initial={{ language, t: TEXTS[language] }} storage={storage}>
      {children}
    </LanguageProvider>
  )
}
