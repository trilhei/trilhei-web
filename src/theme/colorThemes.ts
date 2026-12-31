export const COLOR_THEMES = ['default', 'light', 'dark', 'dracula'] as const

export type ThemeId = (typeof COLOR_THEMES)[number]

export const DEFAULT_COLOR_THEME: ThemeId = COLOR_THEMES[0]

export const normalizeTheme = (raw: unknown): ThemeId => COLOR_THEMES.find((id) => id === raw) ?? DEFAULT_COLOR_THEME
