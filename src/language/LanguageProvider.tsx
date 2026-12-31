import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useOtherTab } from '../hooks/useOtherTab'
import { serverAnswers } from '../lib/serverAnswers'
import { LanguageContext } from './languageContext'
import { normalizeLanguage, optionOf } from './languages'
import { loadTexts, saveLanguage } from './storage'
import type { ReactNode } from 'react'
import type { Texts } from './en'
import type { Language } from './languages'

const reloadPage = () => window.location.reload()

type Props = {
  initial: { language: Language; t: Texts }
  storage?: Storage
  load?: typeof loadTexts
  reload?: () => void
  children: ReactNode
}

export function LanguageProvider({
  initial,
  storage = window.localStorage,
  load = loadTexts,
  reload = reloadPage,
  children,
}: Props) {
  const [shown, setShown] = useState(initial)
  const [arriving, setArriving] = useState<Language | null>(null)
  const [failed, setFailed] = useState(false)
  const lastRequest = useRef(0)
  const failedBefore = useRef(false)

  // Quem escolhe duas vezes seguidas fica com a última, mesmo que a primeira demore mais para chegar
  const show = useCallback(
    async (language: Language, onShown?: () => void) => {
      const secondTry = failedBefore.current
      failedBefore.current = false
      const request = (lastRequest.current += 1)
      setArriving(language)
      setFailed(false)
      try {
        const t = await load(language)
        if (request !== lastRequest.current) return
        setShown({ language, t })
        setArriving(null)
        onShown?.()
      } catch (error) {
        if (request !== lastRequest.current) return
        console.error('Could not load the texts of the language.', error)
        failedBefore.current = true
        // Uma aba aberta antes de uma versão nova pede um arquivo que não existe mais, e o navegador pode guardar a falha
        // de antes. Nos dois casos, só recarregar resolve, e a pessoa já pediu duas vezes
        if (
          secondTry &&
          (await serverAnswers()) &&
          request === lastRequest.current &&
          saveLanguage(storage, language)
        ) {
          reload()
          return
        }
        if (request !== lastRequest.current) return
        setArriving(null)
        setFailed(true)
      }
    },
    [load, reload, storage],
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
    () => ({
      ...shown,
      locale: optionOf(shown.language).locale,
      chosen: arriving ?? shown.language,
      failed,
      changeLanguage,
    }),
    [shown, arriving, failed, changeLanguage],
  )
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}
