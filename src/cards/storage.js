import { discardOld, isValidDay } from '../lib/dates'
import { FORMATOS, NIVEIS, normalizarCartao } from './model'
import { criarResposta, juntarRespostas, normalizarRespostas } from './respostas'
import { STAGES, esgotarTempo, responder } from './revisao'

const REVISOES = 'revisoes'
const REVISOES_BACKUP = 'revisoes_backup'
const RESPOSTAS = 'respostas'
const PREFERENCIAS = 'revisao_preferencias'
const CARTOES = 'cartoes'
const CARTOES_BACKUP = 'cartoes_backup'

// Zero quer dizer todos os cartões da escolha
export const QUANTIDADES = [10, 20, 30, 0]

export const PREFERENCIAS_PADRAO = {
  nivel: null,
  formato: 'flashcards',
  quantidade: 10,
  tempo: false,
  escondidos: [],
  niveis: {},
}

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)
const contador = (value, minimo) => Number.isInteger(value) && value >= minimo
const isText = (value) => typeof value === 'string' && value !== ''

function parseJson(texto) {
  try {
    return JSON.parse(texto)
  } catch {
    return undefined
  }
}

function write(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value))
    return true
  } catch (error) {
    console.error('Não foi possível salvar a revisão.', error)
    return false
  }
}

function ehRegistro(raw) {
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

export function normalizarRevisoes(raw) {
  if (!isObject(raw)) return {}
  return Object.fromEntries(
    Object.entries(raw)
      .filter(([, record]) => ehRegistro(record))
      .map(([id, { passo, proxima, ultima, vezes, erros }]) => [id, { passo, proxima, ultima, vezes, erros }]),
  )
}

function guardarCorrompido(storage, key, texto) {
  try {
    storage.setItem(key, texto)
  } catch (error) {
    console.error('Não foi possível guardar a revisão corrompida.', error)
  }
}

export function carregarRevisoes(storage) {
  const texto = storage.getItem(REVISOES)
  if (texto === null) return {}
  const value = parseJson(texto)
  if (isObject(value)) return normalizarRevisoes(value)
  guardarCorrompido(storage, REVISOES_BACKUP, texto)
  return {}
}

export const carregarRespostas = (storage) => normalizarRespostas(parseJson(storage.getItem(RESPOSTAS)))

export function acrescentarRespostas(storage, newItems, now) {
  const currentItems = carregarRespostas(storage)
  const juntas = juntarRespostas(currentItems, newItems)
  return juntas === currentItems || write(storage, RESPOSTAS, discardOld(juntas, now))
}

// Lê de novo antes de gravar, para não apagar uma resposta dada em outra aba
function mudarRevisao(storage, id, change, aoSalvar = () => {}) {
  const revisoes = carregarRevisoes(storage)
  const previous = revisoes[id]
  const record = change(previous)
  if (record === previous) return true
  if (!write(storage, REVISOES, { ...revisoes, [id]: record })) return false
  aoSalvar(previous)
  return true
}

// O histórico vem depois do progresso: sem espaço para ele, a revisão continua valendo
export function registrarResposta(storage, id, resposta) {
  return mudarRevisao(
    storage,
    id,
    (record) => responder(record, resposta),
    (previous) => acrescentarRespostas(storage, [criarResposta(id, previous, resposta)], resposta.now),
  )
}

export function registrarTempoEsgotado(storage, id, today) {
  return mudarRevisao(storage, id, (record) => esgotarTempo(record, today))
}

export function acrescentarRevisoes(storage, newItems) {
  const currentItems = carregarRevisoes(storage)
  const maisRecentes = Object.entries(newItems).filter(
    ([id, { ultima }]) => !currentItems[id] || ultima > currentItems[id].ultima,
  )
  return maisRecentes.length === 0 || write(storage, REVISOES, { ...currentItems, ...Object.fromEntries(maisRecentes) })
}

export function normalizarPreferencias(raw) {
  if (!isObject(raw)) return PREFERENCIAS_PADRAO
  return {
    nivel: NIVEIS.includes(raw.nivel) ? raw.nivel : null,
    formato: FORMATOS.includes(raw.formato) ? raw.formato : PREFERENCIAS_PADRAO.formato,
    quantidade: QUANTIDADES.includes(raw.quantidade) ? raw.quantidade : PREFERENCIAS_PADRAO.quantidade,
    tempo: raw.tempo === true,
    escondidos: Array.isArray(raw.escondidos) ? raw.escondidos.filter(isText) : [],
    niveis: isObject(raw.niveis)
      ? Object.fromEntries(Object.entries(raw.niveis).filter(([, nivel]) => NIVEIS.includes(nivel)))
      : {},
  }
}

export function carregarPreferencias(storage) {
  return normalizarPreferencias(parseJson(storage.getItem(PREFERENCIAS)))
}

export function salvarPreferencias(storage, preferencias) {
  return write(storage, PREFERENCIAS, preferencias)
}

export function juntarPreferencias(currentItems, newItems) {
  return {
    ...currentItems,
    escondidos: [...new Set([...currentItems.escondidos, ...newItems.escondidos])],
    niveis: { ...newItems.niveis, ...currentItems.niveis },
  }
}

export const normalizarCartoes = (raw) => (Array.isArray(raw) ? raw.map(normalizarCartao).filter(Boolean) : [])

// Só os cartões da pessoa. Os prontos vêm com o app e nunca são gravados aqui
export function carregarCartoes(storage) {
  const texto = storage.getItem(CARTOES)
  if (texto === null) return []
  const value = parseJson(texto)
  if (Array.isArray(value)) return normalizarCartoes(value)
  guardarCorrompido(storage, CARTOES_BACKUP, texto)
  return []
}

export function salvarCartoes(storage, cartoes) {
  return write(storage, CARTOES, cartoes)
}

// Os prontos vêm primeiro e nunca são trocados por um cartão da pessoa com o mesmo id
export function comOsDaPessoa(prontos, storage) {
  const ids = new Set(prontos.map(({ id }) => id))
  return [...prontos, ...carregarCartoes(storage).filter(({ id }) => !ids.has(id))]
}
