import type { TextStorage } from '../lib/textStorage'

const KEY = 'tema'

export const TEMAS = [
  { id: 'padrao', nome: 'Gray' },
  { id: 'claro', nome: 'Light' },
  { id: 'escuro', nome: 'Dark' },
  { id: 'dracula', nome: 'Dracula' },
] as const

export type ThemeId = (typeof TEMAS)[number]['id']

export const TEMA_PADRAO: ThemeId = TEMAS[0].id

export const normalizarTema = (raw: unknown): ThemeId => TEMAS.find(({ id }) => id === raw)?.id ?? TEMA_PADRAO

export function carregarTema(storage: TextStorage) {
  try {
    return normalizarTema(JSON.parse(storage.getItem(KEY) ?? 'null'))
  } catch {
    return TEMA_PADRAO
  }
}

export function salvarTema(storage: TextStorage, tema: ThemeId) {
  try {
    storage.setItem(KEY, JSON.stringify(tema))
    return true
  } catch (error) {
    console.error('Não foi possível salvar o tema escolhido.', error)
    return false
  }
}

export function aplicarTema(tema: ThemeId, pagina = document) {
  pagina.documentElement.dataset.tema = tema
  const fundo = getComputedStyle(pagina.body).backgroundColor
  // A barra do celular acompanha o fundo do app
  if (fundo) pagina.querySelector('meta[name="theme-color"]')?.setAttribute('content', fundo)
}
