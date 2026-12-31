import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { en } from '@/language/en'
import { COLOR_THEMES, DEFAULT_COLOR_THEME, normalizeTheme } from '@/theme/colorThemes'
import { loadTheme, saveTheme } from '@/theme/theme'

const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')
const colorsOf = (id: string) => {
  const block = css.match(new RegExp(`\\[data-theme="${id}"\\] \\{([^}]*)\\}`))![1]
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+): (\d+ \d+ \d+);/g)].map(([, name, value]) => [name, value.split(' ').map(Number)]),
  )
}
const luminance = (color: number[]) => {
  const [r, g, b] = color.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: number[], b: number[]) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

const TEXT_COLORS: [string, string[]][] = [
  ['tinta', ['fundo', 'cartao', 'apagado']],
  ['tinta-fraca', ['fundo', 'cartao']],
  ['tomate-escuro', ['fundo', 'cartao', 'tomate-fundo']],
  ['folha-escuro', ['fundo', 'cartao']],
  ['sobre', ['destaque', 'destaque-forte', 'tomate', 'tomate-escuro', 'ambar-escuro', 'ceu-escuro']],
  ['painel-texto', ['painel', 'painel-descanso']],
  ['painel-fraco', ['painel', 'painel-descanso']],
]
const SHAPES: [string, string[]][] = [
  ['borda', ['cartao']],
  ['sobre', ['folha']],
  ['destaque', ['fundo', 'cartao']],
  ['tomate', ['cartao']],
  ['folha', ['cartao']],
  ['painel-foco', ['painel']],
  ['painel-pausa', ['painel-descanso']],
]

describe('temas de cores', () => {
  beforeEach(() => localStorage.clear())

  it('são quatro, e o cinza é o padrão', () => {
    expect(COLOR_THEMES.map((id) => en.settings.themes[id])).toEqual(['Gray', 'Light', 'Dark', 'Dracula'])
    expect(DEFAULT_COLOR_THEME).toBe(COLOR_THEMES[0])
    expect(loadTheme(localStorage)).toBe(DEFAULT_COLOR_THEME)
  })

  it('a escolha salva volta igual, e um valor desconhecido vira o padrão', () => {
    expect(saveTheme(localStorage, 'dracula')).toBe(true)
    expect(loadTheme(localStorage)).toBe('dracula')
    for (const strange of ['"neon"', '{', 'null', '{"id":"dark"}']) {
      localStorage.setItem('theme', strange)
      expect(loadTheme(localStorage)).toBe(DEFAULT_COLOR_THEME)
    }
    expect(normalizeTheme(['dark'])).toBe(DEFAULT_COLOR_THEME)
  })

  it('sem espaço para gravar, avisa quem chamou e não derruba a tela', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error('cheio')
      },
    }
    expect(saveTheme(full, 'dark')).toBe(false)
    vi.restoreAllMocks()
  })

  it.each(COLOR_THEMES)('%s define todas as cores, com textos em 4,5 para 1 e formas em 3 para 1', (id) => {
    const palette = colorsOf(id)
    expect(Object.keys(palette).sort()).toEqual(Object.keys(colorsOf(DEFAULT_COLOR_THEME)).sort())
    const weakPairs = (pairs: [string, string[]][], minimum: number) =>
      pairs.flatMap(([front, backgrounds]) =>
        backgrounds
          .map((background) => [`${front} em ${background}`, contrast(palette[front], palette[background])] as const)
          .filter(([, ratio]) => ratio < minimum)
          .map(([pair, ratio]) => `${pair}: ${ratio.toFixed(2)}`),
      )
    expect([...weakPairs(TEXT_COLORS, 4.5), ...weakPairs(SHAPES, 3)]).toEqual([])
  })
})
