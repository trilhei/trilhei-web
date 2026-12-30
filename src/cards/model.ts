import { isOneOf } from '../lib/isOneOf'

export const NIVEIS = ['iniciante', 'intermediario', 'avancado'] as const
export const FORMATOS = ['flashcards', 'alternativas', 'verdadeiro-falso'] as const

export type CardLevel = (typeof NIVEIS)[number]
export type CardFormat = (typeof FORMATOS)[number]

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

// Zero quer dizer todos os cartões da escolha
export const QUANTIDADES = [10, 20, 30, 0] as const

// The level the person gave to a card, by card id
export type CardLevels = Record<string, CardLevel>

export type ReviewPreferences = {
  nivel: CardLevel | null
  formato: CardFormat
  quantidade: (typeof QUANTIDADES)[number]
  tempo: boolean
  escondidos: string[]
  niveis: CardLevels
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const texto = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

function normalizarAlternativas(raw: unknown): CardOption[] {
  if (!Array.isArray(raw)) return []
  const alternativas = raw
    .filter(isObject)
    .map((item) => ({
      texto: texto(item.texto),
      certa: item.certa === true,
      motivo: texto(item.motivo),
      afirmacao: texto(item.afirmacao),
    }))
    .filter((alternativa) => alternativa.texto !== '')
  const certas = alternativas.filter(({ certa }) => certa).length
  return certas === 1 && alternativas.length > 1 ? alternativas : []
}

function normalizarFonte(raw: unknown): Card['fonte'] {
  if (!isObject(raw)) return null
  const fonte = { titulo: texto(raw.titulo), url: texto(raw.url) }
  return fonte.titulo !== '' && fonte.url.startsWith('https://') ? fonte : null
}

export function normalizarCartao(raw: unknown): Card | null {
  if (!isObject(raw)) return null
  const id = texto(raw.id)
  const assunto = texto(raw.assunto)
  const pergunta = texto(raw.pergunta)
  const resposta = texto(raw.resposta)
  const alternativas = normalizarAlternativas(raw.alternativas)
  if (id === '' || assunto === '' || pergunta === '' || (resposta === '' && alternativas.length === 0)) return null

  return {
    id,
    assunto,
    tema: texto(raw.tema) || 'Geral',
    nivel: isOneOf(NIVEIS, raw.nivel) ? raw.nivel : null,
    tipo: alternativas.length > 0 ? 'alternativas' : 'aberta',
    pergunta,
    dica: texto(raw.dica),
    alternativas,
    resposta,
    fonte: normalizarFonte(raw.fonte),
  }
}

// O cartão de mesmo id troca de texto no lugar em que estava. O progresso fica à parte, pelo id
export function juntarCartoes(currentItems: Card[], newItems: Card[]) {
  const byId = new Map(currentItems.map((cartao: Card) => [cartao.id, cartao]))
  for (const cartao of newItems) byId.set(cartao.id, cartao)
  return [...byId.values()]
}
