import { isOneOf } from '../lib/isOneOf'

export const LEVELS = ['iniciante', 'intermediario', 'avancado'] as const
export const FORMATS = ['flashcards', 'alternativas', 'verdadeiro-falso'] as const

export type CardLevel = (typeof LEVELS)[number]
export type CardFormat = (typeof FORMATS)[number]

export type CardOption = { texto: string; certa: boolean; motivo: string; afirmacao: string }

export type Card = {
  id: string
  assunto: string
  tema: string
  nivel: CardLevel | null
  tipo: 'alternativas' | 'aberta'
  pergunta: string
  dica: string
  alternativas: CardOption[]
  resposta: string
  fonte: { titulo: string; url: string } | null
}

// Zero means every card of the choice
export const COUNTS = [10, 20, 30, 0] as const

// The level the person gave to a card, by card id
export type CardLevels = Record<string, CardLevel>

export type ReviewPreferences = {
  nivel: CardLevel | null
  formato: CardFormat
  quantidade: (typeof COUNTS)[number]
  tempo: boolean
  escondidos: string[]
  niveis: CardLevels
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const texto = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

function normalizeOptions(raw: unknown): CardOption[] {
  if (!Array.isArray(raw)) return []
  const alternativas = raw
    .filter(isObject)
    .map((item) => ({
      texto: texto(item.texto),
      certa: item.certa === true,
      motivo: texto(item.motivo),
      afirmacao: texto(item.afirmacao),
    }))
    .filter((option) => option.texto !== '')
  const rightOnes = alternativas.filter(({ certa }) => certa).length
  return rightOnes === 1 && alternativas.length > 1 ? alternativas : []
}

function normalizeSource(raw: unknown): Card['fonte'] {
  if (!isObject(raw)) return null
  const fonte = { titulo: texto(raw.titulo), url: texto(raw.url) }
  return fonte.titulo !== '' && fonte.url.startsWith('https://') ? fonte : null
}

export function normalizeCard(raw: unknown): Card | null {
  if (!isObject(raw)) return null
  const id = texto(raw.id)
  const assunto = texto(raw.assunto)
  const pergunta = texto(raw.pergunta)
  const resposta = texto(raw.resposta)
  const alternativas = normalizeOptions(raw.alternativas)
  if (id === '' || assunto === '' || pergunta === '' || (resposta === '' && alternativas.length === 0)) return null

  return {
    id,
    assunto,
    tema: texto(raw.tema) || 'Geral',
    nivel: isOneOf(LEVELS, raw.nivel) ? raw.nivel : null,
    tipo: alternativas.length > 0 ? 'alternativas' : 'aberta',
    pergunta,
    dica: texto(raw.dica),
    alternativas,
    resposta,
    fonte: normalizeSource(raw.fonte),
  }
}

// A card with the same id changes its text in place. The progress is kept apart, by id
export function mergeCards(currentItems: Card[], newItems: Card[]) {
  const byId = new Map(currentItems.map((cartao) => [cartao.id, cartao]))
  for (const cartao of newItems) byId.set(cartao.id, cartao)
  return [...byId.values()]
}
