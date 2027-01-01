import { discardOld } from '../lib/dates'
import { withAppTopic } from './catalog'
import { createAnswer, mergeAnswers, normalizeAnswers } from './answers'
import { normalizeCards, normalizePreferences } from './model'
import { answer, normalizeReviews, runOutOfTime } from './schedule'
import type { TextStorage } from '../lib/textStorage'
import type { Answer, AnswerRecord } from './answers'
import type { Card, ReviewPreferences } from './model'
import type { CardReview, CardReviews } from './schedule'

const REVIEWS = 'cardReviews'
const REVIEWS_BACKUP = 'cardReviews_backup'
const ANSWERS = 'reviewAnswers'
const PREFERENCES = 'reviewPreferences'
const CARDS = 'cards'
const CARDS_BACKUP = 'cards_backup'

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
function parseJson(text: string | null): unknown {
  try {
    return JSON.parse(text ?? 'null')
  } catch {
    return undefined
  }
}

function write(storage: TextStorage, key: string, value: unknown) {
  try {
    storage.setItem(key, JSON.stringify(value))
    return true
  } catch (error) {
    console.error('Could not save the review.', error)
    return false
  }
}

function keepCorrupted(storage: TextStorage, key: string, text: string) {
  try {
    storage.setItem(key, text)
  } catch (error) {
    console.error('Could not keep the corrupted review.', error)
  }
}

export function loadReviews(storage: TextStorage) {
  const text = storage.getItem(REVIEWS)
  if (text === null) return {}
  const value = parseJson(text)
  if (isObject(value)) return normalizeReviews(value)
  keepCorrupted(storage, REVIEWS_BACKUP, text)
  return {}
}

export const loadAnswers = (storage: TextStorage) => normalizeAnswers(parseJson(storage.getItem(ANSWERS)))

export function addAnswers(storage: TextStorage, newItems: AnswerRecord[], now: number) {
  const currentItems = loadAnswers(storage)
  const merged = mergeAnswers(currentItems, newItems)
  return merged === currentItems || write(storage, ANSWERS, discardOld(merged, now))
}

// Lê de novo antes de gravar, para não apagar uma resposta dada em outra aba
function changeReview(
  storage: TextStorage,
  id: string,
  change: (previous: CardReview | undefined) => CardReview | undefined,
  onSaved: (previous: CardReview | undefined) => void = () => {},
) {
  const cardReviews = loadReviews(storage)
  const previous = cardReviews[id]
  const record = change(previous)
  if (record === previous) return true
  if (!write(storage, REVIEWS, { ...cardReviews, [id]: record })) return false
  onSaved(previous)
  return true
}

// O histórico vem depois do progresso: sem espaço para ele, a revisão ainda conta
export function recordAnswer(storage: TextStorage, id: string, given: Answer) {
  return changeReview(
    storage,
    id,
    (record: CardReview | undefined) => answer(record, given),
    (previous) => addAnswers(storage, [createAnswer(id, previous, given)], given.now),
  )
}

export function recordTimeOut(storage: TextStorage, id: string, today: string) {
  return changeReview(storage, id, (record: CardReview | undefined) => runOutOfTime(record, today))
}

export function addReviews(storage: TextStorage, newItems: CardReviews) {
  const currentItems = loadReviews(storage)
  const newer = Object.entries(newItems).filter(([id, { lastDate }]) => {
    const current = currentItems[id]
    return current === undefined || lastDate > current.lastDate
  })
  return newer.length === 0 || write(storage, REVIEWS, { ...currentItems, ...Object.fromEntries(newer) })
}

export function loadPreferences(storage: TextStorage) {
  return normalizePreferences(parseJson(storage.getItem(PREFERENCES)))
}

export const hasPreferences = (storage: TextStorage) => storage.getItem(PREFERENCES) !== null

export function savePreferences(storage: TextStorage, preferences: ReviewPreferences) {
  return write(storage, PREFERENCES, preferences)
}

// Só os cartões da pessoa. Os prontos vêm com o app e nunca são gravados aqui
export function loadCards(storage: TextStorage) {
  const text = storage.getItem(CARDS)
  if (text === null) return []
  const value = parseJson(text)
  if (Array.isArray(value)) return normalizeCards(value)
  keepCorrupted(storage, CARDS_BACKUP, text)
  return []
}

export function saveCards(storage: TextStorage, cards: Card[]) {
  return write(storage, CARDS, cards)
}

// Os prontos vêm primeiro e nunca são trocados por um cartão da pessoa com o mesmo id
export function withOwnCards(readyCards: Card[], storage: TextStorage) {
  const ids = new Set(readyCards.map(({ id }) => id))
  const { hidden } = loadPreferences(storage)
  const ownCards = loadCards(storage)
    .filter(({ id }) => !ids.has(id))
    // Um assunto que a pessoa escondeu fica com o nome gravado, para continuar escondido
    .map((card) => (hidden.includes(card.topic) ? card : withAppTopic(card)))
  return [...readyCards, ...ownCards]
}
