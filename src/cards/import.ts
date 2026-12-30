import { convertLegacyCards } from '../backup/legacy'
import { TOPICS } from './catalog'
import { mergeCards, normalizeCard } from './model'
import { normalizeReviews } from './schedule'
import type { Card } from './model'
import type { CardReviews } from './schedule'

// O que o arquivo traz, antes das conferências de `normalizeCard`
type RawCard = Record<string, unknown>

const NO_CARDS = 'This file has no cards the app can read.'

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

// Um assunto que existe no app recebe o cartão. Um novo usa o próprio nome, com a primeira letra maiúscula
function topicOf(name: unknown) {
  const clean = text(name)
  const wanted = clean.toLowerCase()
  const fromApp = TOPICS.find(({ id, name: official }) => id === wanted || official.toLowerCase() === wanted)
  return fromApp?.id ?? clean.charAt(0).toUpperCase() + clean.slice(1)
}

function withTopicAndId(raw: unknown): RawCard | null {
  if (!isObject(raw)) return null
  const topic = topicOf(raw.topic)
  return { ...raw, topic, id: text(raw.id) || `${topic}: ${text(raw.question)}` }
}

function parseJson(content: string): unknown {
  try {
    return JSON.parse(content)
  } catch {
    return null
  }
}

const missesReason = ({ options }: Card) => options.some(({ reason }) => reason === '')

export type CardsFile = { cards: Card[]; cardReviews: CardReviews; incomplete: number; withoutReason: number }

export function readCardsFile(content: string): CardsFile {
  const raw = convertLegacyCards(parseJson(content))
  if (!isObject(raw) || !Array.isArray(raw.cards)) throw new Error(NO_CARDS)
  const rawItems: unknown[] = raw.cards
  const valid = rawItems.map((rawItem) => normalizeCard(withTopicAndId(rawItem))).filter((card) => card !== null)
  if (valid.length === 0) throw new Error(NO_CARDS)
  const cards = mergeCards([], valid)
  return {
    cards,
    cardReviews: normalizeReviews(raw.cardReviews),
    incomplete: rawItems.length - valid.length,
    withoutReason: cards.filter(missesReason).length,
  }
}

type Comparison = { currentItems: Card[]; newItems: Card[]; readyCards: Card[] }

export function compare({ currentItems, newItems, readyCards }: Comparison) {
  const byId = new Map(currentItems.map((card) => [card.id, JSON.stringify(card)]))
  const readyIds = new Set(readyCards.map(({ id }) => id))
  const total = { newItems: 0, changed: 0, same: 0, inApp: 0 }
  for (const card of newItems) {
    if (readyIds.has(card.id)) total.inApp++
    else if (!byId.has(card.id)) total.newItems++
    else if (byId.get(card.id) === JSON.stringify(card)) total.same++
    else total.changed++
  }
  return total
}
