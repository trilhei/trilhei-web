import { TOPICS } from './catalog'
import { mergeCards, normalizeCard } from './model'
import { normalizeReviews } from './storage'
import type { Card } from './model'
import type { CardReviews } from './schedule'

// What the file brings, before the checks of `normalizarCartao`
type RawCard = Record<string, unknown>

const NO_CARDS = 'This file has no cards the app can read.'

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const texto = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

// A topic that exists in the app receives the card. A new one uses its own name, with a capital first letter
function topicOf(nome: unknown) {
  const clean = texto(nome)
  const wanted = clean.toLowerCase()
  const fromApp = TOPICS.find(({ id, nome: official }) => id === wanted || official.toLowerCase() === wanted)
  return fromApp?.id ?? clean.charAt(0).toUpperCase() + clean.slice(1)
}

function withTopicAndId(raw: unknown): RawCard | null {
  if (!isObject(raw)) return null
  const assunto = topicOf(raw.assunto)
  return { ...raw, assunto, id: texto(raw.id) || `${assunto}: ${texto(raw.pergunta)}` }
}

function buildOptions(certa: unknown, motivo: unknown, wrongOnes: unknown, reasons: unknown) {
  return [
    { texto: certa, certa: true, motivo },
    ...list(wrongOnes).map((wrongOne, i) => ({ texto: wrongOne, certa: false, motivo: list(reasons)[i] })),
  ]
}

function replaceWithBlank(sentence: string, word: string) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return sentence.replace(new RegExp(`(?<![A-Za-z])${escaped}(?![A-Za-z'])`), () => '_____')
}

// The study page uses one-letter names: q is a question with options, f is open and w is a word
function fromStudyPage(raw: unknown, assunto: string): RawCard | null {
  if (!isObject(raw)) return null
  const base = { id: raw.id, assunto, tema: raw.t }
  if (raw.q) {
    const [certa, ...wrongOnes] = list(raw.o)
    return { ...base, pergunta: raw.q, alternativas: buildOptions(certa, raw.e, wrongOnes, raw.x) }
  }
  if (raw.f) return { ...base, pergunta: raw.f, resposta: raw.b }
  const word = texto(raw.w)
  const translation = texto(raw.p)
  const sentence = texto(raw.s)
  if (word === '' || sentence === '') return null
  const motivo = [`${word} = ${translation}.`, sentence, texto(raw.tr), texto(raw.n)].filter(Boolean).join(' ')
  return {
    ...base,
    pergunta: replaceWithBlank(sentence, word),
    dica: translation,
    alternativas: buildOptions(word, motivo, raw.m, raw.x),
  }
}

function cardsFromFile(raw: Record<string, unknown>): unknown[] {
  if (Array.isArray(raw.cartoes)) return raw.cartoes
  if (!isObject(raw.nomes)) return []
  return Object.entries(raw.nomes).flatMap(([id, nome]) => {
    const known = TOPICS.some((assunto) => assunto.id === id)
    return list(raw[id]).map((cartao) => fromStudyPage(cartao, known ? id : texto(nome)))
  })
}

function progressFromStudyPage(progresso: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(progresso).map(([id, value]) => {
      const record = isObject(value) ? value : {}
      return [id, { passo: record.lv, proxima: record.due, ultima: record.last, vezes: record.n, erros: record.miss }]
    }),
  )
}

function parseJson(content: string): unknown {
  try {
    return JSON.parse(content)
  } catch {
    return null
  }
}

const missesReason = ({ alternativas }: Card) => alternativas.some(({ motivo }) => motivo === '')

export type CardsFile = { cartoes: Card[]; revisoes: CardReviews; incomplete: number; withoutReason: number }

export function readCardsFile(content: string): CardsFile {
  const raw = parseJson(content)
  if (!isObject(raw)) throw new Error(NO_CARDS)
  const rawItems = cardsFromFile(raw)
  const valid = rawItems.map((rawItem) => normalizeCard(withTopicAndId(rawItem))).filter((cartao) => cartao !== null)
  if (valid.length === 0) throw new Error(NO_CARDS)
  const cartoes = mergeCards([], valid)
  return {
    cartoes,
    revisoes: normalizeReviews(isObject(raw.progresso) ? progressFromStudyPage(raw.progresso) : raw.revisoes),
    incomplete: rawItems.length - valid.length,
    withoutReason: cartoes.filter(missesReason).length,
  }
}

type Comparison = { currentItems: Card[]; newItems: Card[]; readyCards: Card[] }

export function compare({ currentItems, newItems, readyCards }: Comparison) {
  const byId = new Map(currentItems.map((cartao) => [cartao.id, JSON.stringify(cartao)]))
  const readyIds = new Set(readyCards.map(({ id }) => id))
  const total = { newItems: 0, changed: 0, same: 0, inApp: 0 }
  for (const cartao of newItems) {
    if (readyIds.has(cartao.id)) total.inApp++
    else if (!byId.has(cartao.id)) total.newItems++
    else if (byId.get(cartao.id) === JSON.stringify(cartao)) total.same++
    else total.changed++
  }
  return total
}
