import type { TextStorage } from '../lib/textStorage'

const KEY = 'tema'

export const COLOR_THEMES = [
  { id: 'padrao', nome: 'Gray' },
  { id: 'claro', nome: 'Light' },
  { id: 'escuro', nome: 'Dark' },
  { id: 'dracula', nome: 'Dracula' },
] as const

export type ThemeId = (typeof COLOR_THEMES)[number]['id']

export const DEFAULT_COLOR_THEME: ThemeId = COLOR_THEMES[0].id

export const normalizeTheme = (raw: unknown): ThemeId =>
  COLOR_THEMES.find(({ id }) => id === raw)?.id ?? DEFAULT_COLOR_THEME

export function loadTheme(storage: TextStorage) {
  try {
    return normalizeTheme(JSON.parse(storage.getItem(KEY) ?? 'null'))
  } catch {
    return DEFAULT_COLOR_THEME
  }
}

export function saveTheme(storage: TextStorage, tema: ThemeId) {
  try {
    storage.setItem(KEY, JSON.stringify(tema))
    return true
  } catch (error) {
    console.error('Could not save the chosen theme.', error)
    return false
  }
}

export function applyTheme(tema: ThemeId, page = document) {
  page.documentElement.dataset.tema = tema
  const background = getComputedStyle(page.body).backgroundColor
  // The phone's bar follows the background of the app
  if (background) page.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
}
