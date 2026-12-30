import { discardOld, isValidDay } from '../lib/dates'
import { FORMATOS, NIVEIS, QUANTIDADES, normalizarCartao } from './model'
import { criarResposta, juntarRespostas, normalizarRespostas } from './respostas'
import { STAGES, esgotarTempo, responder } from './revisao'
import { isOneOf } from '../lib/isOneOf'
import type { TextStorage } from '../lib/textStorage'
import type { Card, CardLevel, ReviewPreferences } from './model'
import type { Answer, AnswerRecord } from './respostas'
import type { CardReview, CardReviews } from './revisao'

const REVISOES = 'revisoes'
const REVISOES_BACKUP = 'revisoes_backup'
const RESPOSTAS = 'respostas'
const PREFERENCIAS = 'revisao_preferencias'
const CARTOES = 'cartoes'
const CARTOES_BACKUP = 'cartoes_backup'

export const PREFERENCIAS_PADRAO: ReviewPreferences = {
  nivel: null,
  formato: 'flashcards',
  quantidade: 10,
  tempo: false,
  escondidos: [],
  niveis: {},
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const contador = (value: unknown, minimo: number): value is number => Number.isInteger(value) && Number(value) >= minimo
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
    console.error('Não foi possível salvar a revisão.', error)
    return false
  }
}

function ehRegistro(raw: unknown): raw is CardReview {
  return (
    isObject(raw) &&
    contador(raw.passo, 0) &&
    raw.passo < STAGES.length &&
    isValidDay(raw.proxima) &&
    isValidDay(raw.ultima) &&
    contador(raw.vezes, 1) &&
    contador(raw.erros, 0)
  )
}

export function normalizarRevisoes(raw: unknown): CardReviews {
  if (!isObject(raw)) return {}
  return Object.fromEntries(
    Object.entries(raw).flatMap(([id, record]) => {
      if (!ehRegistro(record)) return []
      const { passo, proxima, ultima, vezes, erros } = record
      return [[id, { passo, proxima, ultima, vezes, erros }] as const]
    }),
  )
}

function guardarCorrompido(storage: TextStorage, key: string, texto: string) {
  try {
    storage.setItem(key, texto)
  } catch (error) {
    console.error('Não foi possível guardar a revisão corrompida.', error)
  }
}

export function carregarRevisoes(storage: TextStorage) {
  const texto = storage.getItem(REVISOES)
  if (texto === null) return {}
  const value = parseJson(texto)
  if (isObject(value)) return normalizarRevisoes(value)
  guardarCorrompido(storage, REVISOES_BACKUP, texto)
  return {}
}

export const carregarRespostas = (storage: TextStorage) => normalizarRespostas(parseJson(storage.getItem(RESPOSTAS)))

export function acrescentarRespostas(storage: TextStorage, newItems: AnswerRecord[], now: number) {
  const currentItems = carregarRespostas(storage)
  const juntas = juntarRespostas(currentItems, newItems)
  return juntas === currentItems || write(storage, RESPOSTAS, discardOld(juntas, now))
}

// Lê de novo antes de gravar, para não apagar uma resposta dada em outra aba
function mudarRevisao(
  storage: TextStorage,
  id: string,
  change: (previous: CardReview | undefined) => CardReview | undefined,
  aoSalvar: (previous: CardReview | undefined) => void = () => {},
) {
  const revisoes = carregarRevisoes(storage)
  const previous = revisoes[id]
  const record = change(previous)
  if (record === previous) return true
  if (!write(storage, REVISOES, { ...revisoes, [id]: record })) return false
  aoSalvar(previous)
  return true
}

// O histórico vem depois do progresso: sem espaço para ele, a revisão continua valendo
export function registrarResposta(storage: TextStorage, id: string, resposta: Answer) {
  return mudarRevisao(
    storage,
    id,
    (record: CardReview | undefined) => responder(record, resposta),
    (previous) => acrescentarRespostas(storage, [criarResposta(id, previous, resposta)], resposta.now),
  )
}

export function registrarTempoEsgotado(storage: TextStorage, id: string, today: string) {
  return mudarRevisao(storage, id, (record: CardReview | undefined) => esgotarTempo(record, today))
}

export function acrescentarRevisoes(storage: TextStorage, newItems: CardReviews) {
  const currentItems = carregarRevisoes(storage)
  const maisRecentes = Object.entries(newItems).filter(([id, { ultima }]) => {
    const current = currentItems[id]
    return current === undefined || ultima > current.ultima
  })
  return maisRecentes.length === 0 || write(storage, REVISOES, { ...currentItems, ...Object.fromEntries(maisRecentes) })
}

export function normalizarPreferencias(raw: unknown): ReviewPreferences {
  if (!isObject(raw)) return PREFERENCIAS_PADRAO
  return {
    nivel: isOneOf(NIVEIS, raw.nivel) ? raw.nivel : null,
    formato: isOneOf(FORMATOS, raw.formato) ? raw.formato : PREFERENCIAS_PADRAO.formato,
    quantidade: isOneOf(QUANTIDADES, raw.quantidade) ? raw.quantidade : PREFERENCIAS_PADRAO.quantidade,
    tempo: raw.tempo === true,
    escondidos: Array.isArray(raw.escondidos) ? raw.escondidos.filter(isText) : [],
    niveis: isObject(raw.niveis)
      ? Object.fromEntries(
          Object.entries(raw.niveis).filter((entry): entry is [string, CardLevel] => isOneOf(NIVEIS, entry[1])),
        )
      : {},
  }
}

export function carregarPreferencias(storage: TextStorage) {
  return normalizarPreferencias(parseJson(storage.getItem(PREFERENCIAS)))
}

export function salvarPreferencias(storage: TextStorage, preferencias: ReviewPreferences) {
  return write(storage, PREFERENCIAS, preferencias)
}

export function juntarPreferencias(currentItems: ReviewPreferences, newItems: ReviewPreferences): ReviewPreferences {
  return {
    ...currentItems,
    escondidos: [...new Set([...currentItems.escondidos, ...newItems.escondidos])],
    niveis: { ...newItems.niveis, ...currentItems.niveis },
  }
}

export const normalizarCartoes = (raw: unknown) =>
  Array.isArray(raw) ? raw.map(normalizarCartao).filter((cartao) => cartao !== null) : []

// Só os cartões da pessoa. Os prontos vêm com o app e nunca são gravados aqui
export function carregarCartoes(storage: TextStorage) {
  const texto = storage.getItem(CARTOES)
  if (texto === null) return []
  const value = parseJson(texto)
  if (Array.isArray(value)) return normalizarCartoes(value)
  guardarCorrompido(storage, CARTOES_BACKUP, texto)
  return []
}

export function salvarCartoes(storage: TextStorage, cartoes: Card[]) {
  return write(storage, CARTOES, cartoes)
}

// Os prontos vêm primeiro e nunca são trocados por um cartão da pessoa com o mesmo id
export function comOsDaPessoa(prontos: Card[], storage: TextStorage) {
  const ids = new Set(prontos.map(({ id }) => id))
  return [...prontos, ...carregarCartoes(storage).filter(({ id }) => !ids.has(id))]
}
