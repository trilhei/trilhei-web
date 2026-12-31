import { convertLegacyCards } from '../backup/legacy'
import { FileError } from '../lib/fileError'
import { TOPICS } from './catalog'
import { mergeCards, normalizeCard } from './model'
import { normalizeReviews } from './schedule'
import type { Topic } from './catalog'
import type { Card } from './model'
import type { CardReviews } from './schedule'

// O que o arquivo traz, antes das conferências de `normalizeCard`
type RawCard = Record<string, unknown>

const noCards = () => new FileError('no-cards', 'This file has no cards the app can read.')

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

// Um assunto que existe no app recebe o cartão. Um novo usa o próprio nome, com a primeira letra maiúscula
function topicOf(written: string, namesOf: (topic: Topic) => string[]) {
  const wanted = written.toLowerCase()
  const fromApp = TOPICS.find((topic) => namesOf(topic).some((name) => name.toLowerCase() === wanted))
  return fromApp?.id ?? written.charAt(0).toUpperCase() + written.slice(1)
}

function withTopicAndId(raw: unknown): RawCard | null {
  if (!isObject(raw)) return null
  const written = text(raw.topic)
  const topic = topicOf(written, ({ id, name, namePt }) => [id, name, namePt])
  // O id sai só do nome em inglês, como antes de o app ler os nomes em português. Com outro id, um cartão já importado
  // se repetiria e perderia as datas de revisão
  const topicInId = topicOf(written, ({ id, name }) => [id, name])
  return { ...raw, topic, id: text(raw.id) || `${topicInId}: ${text(raw.question)}` }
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
  if (!isObject(raw) || !Array.isArray(raw.cards)) throw noCards()
  const rawItems: unknown[] = raw.cards
  const valid = rawItems.map((rawItem) => normalizeCard(withTopicAndId(rawItem))).filter((card) => card !== null)
  if (valid.length === 0) throw noCards()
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
