import { discardOld, isValidDay } from '../lib/dates'
import { FORMATS, LEVELS, COUNTS, normalizeCard } from './model'
import { createAnswer, mergeAnswers, normalizeAnswers } from './answers'
import { STAGES, runOutOfTime, answer } from './schedule'
import { isOneOf } from '../lib/isOneOf'
import type { TextStorage } from '../lib/textStorage'
import type { Card, CardLevel, ReviewPreferences } from './model'
import type { Answer, AnswerRecord } from './answers'
import type { CardReview, CardReviews } from './schedule'

const REVIEWS = 'revisoes'
const REVIEWS_BACKUP = 'revisoes_backup'
const ANSWERS = 'respostas'
const PREFERENCES = 'revisao_preferencias'
const CARDS = 'cartoes'
const CARDS_BACKUP = 'cartoes_backup'

export const DEFAULT_PREFERENCES: ReviewPreferences = {
  nivel: null,
  formato: 'flashcards',
  quantidade: 10,
  tempo: false,
  escondidos: [],
  niveis: {},
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isCount = (value: unknown, minimum: number): value is number =>
  Number.isInteger(value) && Number(value) >= minimum
const isText = (value: unknown): value is string => typeof value === 'string' && value !== ''

function parseJson(texto: string | null): unknown {
  try {
    return JSON.parse(texto ?? 'null')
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
    isCount(raw.passo, 0) &&
    raw.passo < STAGES.length &&
    isValidDay(raw.proxima) &&
    isValidDay(raw.ultima) &&
    isCount(raw.vezes, 1) &&
    isCount(raw.erros, 0)
  )
}

export function normalizeReviews(raw: unknown): CardReviews {
  if (!isObject(raw)) return {}
  return Object.fromEntries(
    Object.entries(raw).flatMap(([id, record]) => {
      if (!isRecord(record)) return []
      const { passo, proxima, ultima, vezes, erros } = record
      return [[id, { passo, proxima, ultima, vezes, erros }] as const]
    }),
  )
}

function keepCorrupted(storage: TextStorage, key: string, texto: string) {
  try {
    storage.setItem(key, texto)
  } catch (error) {
    console.error('Could not keep the corrupted review.', error)
  }
}

export function loadReviews(storage: TextStorage) {
  const texto = storage.getItem(REVIEWS)
  if (texto === null) return {}
  const value = parseJson(texto)
  if (isObject(value)) return normalizeReviews(value)
  keepCorrupted(storage, REVIEWS_BACKUP, texto)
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
  const revisoes = loadReviews(storage)
  const previous = revisoes[id]
  const record = change(previous)
  if (record === previous) return true
  if (!write(storage, REVIEWS, { ...revisoes, [id]: record })) return false
  onSaved(previous)
  return true
}

// The history comes after the progress: without space for it, the review still counts
export function recordAnswer(storage: TextStorage, id: string, resposta: Answer) {
  return changeReview(
    storage,
    id,
    (record: CardReview | undefined) => answer(record, resposta),
    (previous) => addAnswers(storage, [createAnswer(id, previous, resposta)], resposta.now),
  )
}

export function recordTimeOut(storage: TextStorage, id: string, today: string) {
  return changeReview(storage, id, (record: CardReview | undefined) => runOutOfTime(record, today))
}

export function addReviews(storage: TextStorage, newItems: CardReviews) {
  const currentItems = loadReviews(storage)
  const newer = Object.entries(newItems).filter(([id, { ultima }]) => {
    const current = currentItems[id]
    return current === undefined || ultima > current.ultima
  })
  return newer.length === 0 || write(storage, REVIEWS, { ...currentItems, ...Object.fromEntries(newer) })
}

export function normalizePreferences(raw: unknown): ReviewPreferences {
  if (!isObject(raw)) return DEFAULT_PREFERENCES
  return {
    nivel: isOneOf(LEVELS, raw.nivel) ? raw.nivel : null,
    formato: isOneOf(FORMATS, raw.formato) ? raw.formato : DEFAULT_PREFERENCES.formato,
    quantidade: isOneOf(COUNTS, raw.quantidade) ? raw.quantidade : DEFAULT_PREFERENCES.quantidade,
    tempo: raw.tempo === true,
    escondidos: Array.isArray(raw.escondidos) ? raw.escondidos.filter(isText) : [],
    niveis: isObject(raw.niveis)
      ? Object.fromEntries(
          Object.entries(raw.niveis).filter((entry): entry is [string, CardLevel] => isOneOf(LEVELS, entry[1])),
        )
      : {},
  }
}

export function loadPreferences(storage: TextStorage) {
  return normalizePreferences(parseJson(storage.getItem(PREFERENCES)))
}

export function savePreferences(storage: TextStorage, preferencias: ReviewPreferences) {
  return write(storage, PREFERENCES, preferencias)
}

export function mergePreferences(currentItems: ReviewPreferences, newItems: ReviewPreferences): ReviewPreferences {
  return {
    ...currentItems,
    escondidos: [...new Set([...currentItems.escondidos, ...newItems.escondidos])],
    niveis: { ...newItems.niveis, ...currentItems.niveis },
  }
}

export const normalizeCards = (raw: unknown) =>
  Array.isArray(raw) ? raw.map(normalizeCard).filter((cartao) => cartao !== null) : []

// Only the person's cards. The ready ones come with the app and are never saved here
export function loadCards(storage: TextStorage) {
  const texto = storage.getItem(CARDS)
  if (texto === null) return []
  const value = parseJson(texto)
  if (Array.isArray(value)) return normalizeCards(value)
  keepCorrupted(storage, CARDS_BACKUP, texto)
  return []
}

export function saveCards(storage: TextStorage, cartoes: Card[]) {
  return write(storage, CARDS, cartoes)
}

// The ready ones come first and are never replaced by a card of the person with the same id
export function withOwnCards(readyCards: Card[], storage: TextStorage) {
  const ids = new Set(readyCards.map(({ id }) => id))
  return [...readyCards, ...loadCards(storage).filter(({ id }) => !ids.has(id))]
}
