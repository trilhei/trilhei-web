import { ASSUNTOS } from './catalogo'
import { juntarCartoes, normalizarCartao } from './model'
import { normalizarRevisoes } from './storage'
import type { Card } from './model'
import type { CardReviews } from './revisao'

// What the file brings, before the checks of `normalizarCartao`
type RawCard = Record<string, unknown>

const SEM_CARTOES = 'This file has no cards the app can read.'

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const texto = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

// Um assunto que já existe no app recebe o cartão. Um novo usa o próprio nome, com a inicial maiúscula
function assuntoDe(nome: unknown) {
  const limpo = texto(nome)
  const wanted = limpo.toLowerCase()
  const doApp = ASSUNTOS.find(({ id, nome: oficial }) => id === wanted || oficial.toLowerCase() === wanted)
  return doApp?.id ?? limpo.charAt(0).toUpperCase() + limpo.slice(1)
}

function comAssuntoEId(raw: unknown): RawCard | null {
  if (!isObject(raw)) return null
  const assunto = assuntoDe(raw.assunto)
  return { ...raw, assunto, id: texto(raw.id) || `${assunto}: ${texto(raw.pergunta)}` }
}

function montarAlternativas(certa: unknown, motivo: unknown, erradas: unknown, motivos: unknown) {
  return [
    { texto: certa, certa: true, motivo },
    ...list(erradas).map((errada, i) => ({ texto: errada, certa: false, motivo: list(motivos)[i] })),
  ]
}

function trocarPorLacuna(frase: string, palavra: string) {
  const escapada = palavra.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return frase.replace(new RegExp(`(?<![A-Za-z])${escapada}(?![A-Za-z'])`), () => '_____')
}

// A página de estudos usa nomes de uma letra: q é pergunta com opções, f é aberta e w é palavra
function daPagina(raw: unknown, assunto: string): RawCard | null {
  if (!isObject(raw)) return null
  const base = { id: raw.id, assunto, tema: raw.t }
  if (raw.q) {
    const [certa, ...erradas] = list(raw.o)
    return { ...base, pergunta: raw.q, alternativas: montarAlternativas(certa, raw.e, erradas, raw.x) }
  }
  if (raw.f) return { ...base, pergunta: raw.f, resposta: raw.b }
  const palavra = texto(raw.w)
  const traducao = texto(raw.p)
  const frase = texto(raw.s)
  if (palavra === '' || frase === '') return null
  const motivo = [`${palavra} = ${traducao}.`, frase, texto(raw.tr), texto(raw.n)].filter(Boolean).join(' ')
  return {
    ...base,
    pergunta: trocarPorLacuna(frase, palavra),
    dica: traducao,
    alternativas: montarAlternativas(palavra, motivo, raw.m, raw.x),
  }
}

function cartoesDoArquivo(raw: Record<string, unknown>): unknown[] {
  if (Array.isArray(raw.cartoes)) return raw.cartoes
  if (!isObject(raw.nomes)) return []
  return Object.entries(raw.nomes).flatMap(([id, nome]) => {
    const conhecido = ASSUNTOS.some((assunto) => assunto.id === id)
    return list(raw[id]).map((cartao) => daPagina(cartao, conhecido ? id : texto(nome)))
  })
}

function progressoDaPagina(progresso: Record<string, unknown>) {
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

const faltaMotivo = ({ alternativas }: Card) => alternativas.some(({ motivo }) => motivo === '')

export type CardsFile = { cartoes: Card[]; revisoes: CardReviews; incompletos: number; semMotivo: number }

export function lerArquivoDeCartoes(content: string): CardsFile {
  const raw = parseJson(content)
  if (!isObject(raw)) throw new Error(SEM_CARTOES)
  const brutos = cartoesDoArquivo(raw)
  const validos = brutos.map((bruto) => normalizarCartao(comAssuntoEId(bruto))).filter((cartao) => cartao !== null)
  if (validos.length === 0) throw new Error(SEM_CARTOES)
  const cartoes = juntarCartoes([], validos)
  return {
    cartoes,
    revisoes: normalizarRevisoes(isObject(raw.progresso) ? progressoDaPagina(raw.progresso) : raw.revisoes),
    incompletos: brutos.length - validos.length,
    semMotivo: cartoes.filter(faltaMotivo).length,
  }
}

type Comparison = { currentItems: Card[]; newItems: Card[]; prontos: Card[] }

export function comparar({ currentItems, newItems, prontos }: Comparison) {
  const byId = new Map(currentItems.map((cartao: Card) => [cartao.id, JSON.stringify(cartao)]))
  const idsProntos = new Set(prontos.map(({ id }) => id))
  const total = { newItems: 0, alterados: 0, iguais: 0, noApp: 0 }
  for (const cartao of newItems) {
    if (idsProntos.has(cartao.id)) total.noApp++
    else if (!byId.has(cartao.id)) total.newItems++
    else if (byId.get(cartao.id) === JSON.stringify(cartao)) total.iguais++
    else total.alterados++
  }
  return total
}
