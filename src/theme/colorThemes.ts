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
