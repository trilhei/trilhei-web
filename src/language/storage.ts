import { normalizeLanguage } from './languages'
import type { TextStorage } from '../lib/textStorage'
import type { Texts } from './en'
import type { Language } from './languages'

const KEY = 'language'

// Cada idioma vira um pedaço separado do build, e só o escolhido é baixado
const FILES: Record<Language, () => Promise<Texts>> = {
  en: () => import('./en').then(({ en }) => en),
  pt: () => import('./pt').then(({ pt }) => pt),
}

export const loadTexts = (language: Language) => FILES[language]()

export function loadLanguage(storage: TextStorage, device: string) {
  try {
    return normalizeLanguage(JSON.parse(storage.getItem(KEY) ?? 'null'), device)
  } catch {
    return normalizeLanguage(null, device)
  }
}

export function saveLanguage(storage: TextStorage, language: Language) {
  try {
    storage.setItem(KEY, JSON.stringify(language))
    return true
  } catch (error) {
    console.error('Could not save the chosen language.', error)
    return false
  }
}
