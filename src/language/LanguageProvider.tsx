import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useOtherTab } from '../hooks/useOtherTab'
import { LanguageContext } from './languageContext'
import { normalizeLanguage, optionOf } from './languages'
import { loadTexts, saveLanguage } from './storage'
import type { ReactNode } from 'react'
import type { Texts } from './en'
import type { Language } from './languages'

type Props = {
  initial: { language: Language; t: Texts }
  storage?: Storage
  load?: typeof loadTexts
  children: ReactNode
}

export function LanguageProvider({ initial, storage = window.localStorage, load = loadTexts, children }: Props) {
  const [shown, setShown] = useState(initial)
  const [failed, setFailed] = useState(false)
  const lastRequest = useRef(0)

  // Quem escolhe duas vezes seguidas fica com a última, mesmo que a primeira demore mais para chegar
  const show = useCallback(
    async (language: Language, onShown?: () => void) => {
      const request = (lastRequest.current += 1)
      try {
        const t = await load(language)
        if (request !== lastRequest.current) return
        setShown({ language, t })
        setFailed(false)
        onShown?.()
      } catch (error) {
        if (request !== lastRequest.current) return
        console.error('Could not load the texts of the language.', error)
        setFailed(true)
      }
    },
    [load],
  )

  const changeLanguage = useCallback(
    (language: Language) => void show(language, () => saveLanguage(storage, language)),
    [show, storage],
  )

  useOtherTab(storage, 'language', (value) => void show(normalizeLanguage(value, navigator.language)))
  useLayoutEffect(() => {
    document.documentElement.lang = optionOf(shown.language).lang
  }, [shown.language])

  const value = useMemo(
    () => ({ ...shown, locale: optionOf(shown.language).locale, failed, changeLanguage }),
    [shown, failed, changeLanguage],
  )
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}
