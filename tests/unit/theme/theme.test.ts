import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { COLOR_THEMES, DEFAULT_COLOR_THEME, loadTheme, normalizeTheme, saveTheme } from '@/theme/theme'

const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')
const cores = (id: string) => {
  const bloco = css.match(new RegExp(`\\[data-theme="${id}"\\] \\{([^}]*)\\}`))![1]
  return Object.fromEntries(
    [...bloco.matchAll(/--([\w-]+): (\d+ \d+ \d+);/g)].map(([, name, value]) => [name, value.split(' ').map(Number)]),
  )
}
const luz = (color: number[]) => {
  const [r, g, b] = color.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contraste = (a: number[], b: number[]) => {
  const [clara, escura] = [luz(a), luz(b)].sort((x, y) => y - x)
  return (clara + 0.05) / (escura + 0.05)
}

const TEXTOS: [string, string[]][] = [
  ['tinta', ['fundo', 'cartao', 'apagado']],
  ['tinta-fraca', ['fundo', 'cartao']],
  ['tomate-escuro', ['fundo', 'cartao', 'tomate-fundo']],
  ['folha-escuro', ['fundo', 'cartao']],
  ['sobre', ['destaque', 'destaque-forte', 'tomate', 'tomate-escuro', 'ambar-escuro', 'ceu-escuro']],
  ['painel-texto', ['painel', 'painel-descanso']],
  ['painel-fraco', ['painel', 'painel-descanso']],
]
const FORMAS: [string, string[]][] = [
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
    expect(COLOR_THEMES.map(({ name }) => name)).toEqual(['Gray', 'Light', 'Dark', 'Dracula'])
    expect(DEFAULT_COLOR_THEME).toBe(COLOR_THEMES[0].id)
    expect(loadTheme(localStorage)).toBe(DEFAULT_COLOR_THEME)
  })

  it('a escolha salva volta igual, e um valor desconhecido vira o padrão', () => {
    expect(saveTheme(localStorage, 'dracula')).toBe(true)
    expect(loadTheme(localStorage)).toBe('dracula')
    for (const estranho of ['"neon"', '{', 'null', '{"id":"dark"}']) {
      localStorage.setItem('theme', estranho)
      expect(loadTheme(localStorage)).toBe(DEFAULT_COLOR_THEME)
    }
    expect(normalizeTheme(['dark'])).toBe(DEFAULT_COLOR_THEME)
  })

  it('sem espaço para gravar, avisa quem chamou e não derruba a tela', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const cheio = {
      getItem: () => null,
      setItem: () => {
        throw new Error('cheio')
      },
    }
    expect(saveTheme(cheio, 'dark')).toBe(false)
    vi.restoreAllMocks()
  })

  it.each(COLOR_THEMES)('$name define todas as cores, com textos em 4,5 para 1 e formas em 3 para 1', ({ id }) => {
    const paleta = cores(id)
    expect(Object.keys(paleta).sort()).toEqual(Object.keys(cores(DEFAULT_COLOR_THEME)).sort())
    const fracos = (pares: [string, string[]][], minimum: number) =>
      pares.flatMap(([frente, fundos]) =>
        fundos
          .map((fundo) => [`${frente} em ${fundo}`, contraste(paleta[frente], paleta[fundo])] as const)
          .filter(([, razao]) => razao < minimum)
          .map(([par, razao]) => `${par}: ${razao.toFixed(2)}`),
      )
    expect([...fracos(TEXTOS, 4.5), ...fracos(FORMAS, 3)]).toEqual([])
  })
})
