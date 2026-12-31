// `lang` vai para o atributo da página, e `locale` formata as datas
export const LANGUAGES = [
  { id: 'en', name: 'English', lang: 'en', locale: 'en-US' },
  { id: 'pt', name: 'Português', lang: 'pt-BR', locale: 'pt-BR' },
] as const

export type LanguageOption = (typeof LANGUAGES)[number]
export type Language = LanguageOption['id']

// Sem uma escolha válida, vale o idioma do aparelho
export function normalizeLanguage(value: unknown, device: string): Language {
  const chosen = LANGUAGES.find(({ id }) => id === value)
  if (chosen) return chosen.id
  return /^pt(-|$)/i.test(device) ? 'pt' : 'en'
}

export const optionOf = (language: Language): LanguageOption => LANGUAGES.find(({ id }) => id === language)!
