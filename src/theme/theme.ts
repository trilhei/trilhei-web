import type { TextStorage } from '../lib/textStorage'

const KEY = 'theme'

export const COLOR_THEMES = [
  { id: 'default', name: 'Gray' },
  { id: 'light', name: 'Light' },
  { id: 'dark', name: 'Dark' },
  { id: 'dracula', name: 'Dracula' },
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

export function saveTheme(storage: TextStorage, theme: ThemeId) {
  try {
    storage.setItem(KEY, JSON.stringify(theme))
    return true
  } catch (error) {
    console.error('Could not save the chosen theme.', error)
    return false
  }
}

export function applyTheme(theme: ThemeId, page = document) {
  page.documentElement.dataset.theme = theme
  const background = getComputedStyle(page.body).backgroundColor
  // The phone's bar follows the background of the app
  if (background) page.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
}
