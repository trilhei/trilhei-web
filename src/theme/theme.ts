import { DEFAULT_COLOR_THEME, normalizeTheme } from './colorThemes'
import type { TextStorage } from '../lib/textStorage'
import type { ThemeId } from './colorThemes'

const KEY = 'theme'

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
