import { discardOld, isValidDay } from '../lib/dates'
import { FORMATS, LEVELS, COUNTS, normalizeCard } from './model'
import { createAnswer, mergeAnswers, normalizeAnswers } from './answers'
import { STAGES, runOutOfTime, answer } from './schedule'
import { isOneOf } from '../lib/isOneOf'
import type { TextStorage } from '../lib/textStorage'
import type { Card, CardLevel, ReviewPreferences } from './model'
import type { Answer, AnswerRecord } from './answers'
import type { CardReview, CardReviews } from './schedule'

const REVIEWS = 'cardReviews'
const REVIEWS_BACKUP = 'cardReviews_backup'
const ANSWERS = 'reviewAnswers'
const PREFERENCES = 'reviewPreferences'
const CARDS = 'cards'
const CARDS_BACKUP = 'cards_backup'

export const DEFAULT_PREFERENCES: ReviewPreferences = {
  level: null,
  format: 'flashcards',
  count: 10,
  timed: false,
  hidden: [],
  levels: {},
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isCount = (value: unknown, minimum: number): value is number =>
  Number.isInteger(value) && Number(value) >= minimum
const isText = (value: unknown): value is string => typeof value === 'string' && value !== ''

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

function isRecord(raw: unknown): raw is CardReview {
  return (
    isObject(raw) &&
    isCount(raw.stage, 0) &&
    raw.stage < STAGES.length &&
    isValidDay(raw.dueDate) &&
    isValidDay(raw.lastDate) &&
    isCount(raw.reviews, 1) &&
    isCount(raw.misses, 0)
  )
}

export function normalizeReviews(raw: unknown): CardReviews {
  if (!isObject(raw)) return {}
  return Object.fromEntries(
    Object.entries(raw).flatMap(([id, record]) => {
      if (!isRecord(record)) return []
      const { stage, dueDate, lastDate, reviews, misses } = record
      return [[id, { stage, dueDate, lastDate, reviews, misses }] as const]
    }),
  )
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

// Reads again before writing, so an answer given in another tab is not erased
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

// The history comes after the progress: without space for it, the review still counts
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

export function normalizePreferences(raw: unknown): ReviewPreferences {
  if (!isObject(raw)) return DEFAULT_PREFERENCES
  return {
    level: isOneOf(LEVELS, raw.level) ? raw.level : null,
    format: isOneOf(FORMATS, raw.format) ? raw.format : DEFAULT_PREFERENCES.format,
    count: isOneOf(COUNTS, raw.count) ? raw.count : DEFAULT_PREFERENCES.count,
    timed: raw.timed === true,
    hidden: Array.isArray(raw.hidden) ? raw.hidden.filter(isText) : [],
    levels: isObject(raw.levels)
      ? Object.fromEntries(
          Object.entries(raw.levels).filter((entry): entry is [string, CardLevel] => isOneOf(LEVELS, entry[1])),
        )
      : {},
  }
}

export function loadPreferences(storage: TextStorage) {
  return normalizePreferences(parseJson(storage.getItem(PREFERENCES)))
}

export function savePreferences(storage: TextStorage, preferences: ReviewPreferences) {
  return write(storage, PREFERENCES, preferences)
}

export function mergePreferences(currentItems: ReviewPreferences, newItems: ReviewPreferences): ReviewPreferences {
  return {
    ...currentItems,
    hidden: [...new Set([...currentItems.hidden, ...newItems.hidden])],
    levels: { ...newItems.levels, ...currentItems.levels },
  }
}

export const normalizeCards = (raw: unknown) =>
  Array.isArray(raw) ? raw.map(normalizeCard).filter((card) => card !== null) : []

// Only the person's cards. The ready ones come with the app and are never saved here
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

// The ready ones come first and are never replaced by a card of the person with the same id
export function withOwnCards(readyCards: Card[], storage: TextStorage) {
  const ids = new Set(readyCards.map(({ id }) => id))
  return [...readyCards, ...loadCards(storage).filter(({ id }) => !ids.has(id))]
}
