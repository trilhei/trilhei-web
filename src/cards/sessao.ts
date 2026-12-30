import { situacao } from './revisao'
import type { Card, CardFormat, CardLevel, CardOption, CardLevels, ReviewPreferences } from './model'
import type { CardReviews, ReviewStatus } from './revisao'

// Math.random in the app, and a fixed sequence in the tests
export type Random = () => number

export type SessionItem = { cartao: Card; treino: boolean; ordem: number[]; mostrada: number | null }

const MINIMO_PARA_EQUILIBRAR = 10

// Ler quatro alternativas, ou lembrar sem opções, leva mais tempo que julgar uma frase
export const segundosPorCartao = (formato: CardFormat) => (formato === 'verdadeiro-falso' ? 15 : 30)

const inteiroAte = (limit: number, sorteio: Random) => Math.floor(sorteio() * limit)

function embaralhar<T>(list: T[], sorteio: Random) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = inteiroAte(i + 1, sorteio)
    const [a, b] = [copy[i], copy[j]]
    if (a === undefined || b === undefined) continue
    copy[i] = b
    copy[j] = a
  }
  return copy
}

export const nivelDe = (cartao: Card, niveis: CardLevels): CardLevel | null => niveis[cartao.id] ?? cartao.nivel

type CardFilter = Pick<ReviewPreferences, 'nivel' | 'escondidos' | 'niveis'> & {
  assunto: string | null
  tema: string | null
}

export function filtrar(cartoes: Card[], { assunto, tema, nivel, escondidos, niveis }: CardFilter) {
  return cartoes.filter(
    (cartao: Card) =>
      !escondidos.includes(cartao.assunto) &&
      (assunto === null || cartao.assunto === assunto) &&
      (tema === null || cartao.tema === tema) &&
      (nivel === null || nivelDe(cartao, niveis) === nivel),
  )
}

const temAfirmacao = (certa: boolean) => (alternativa: CardOption) =>
  alternativa.certa === certa && alternativa.afirmacao !== ''

// Verdadeiro ou falso pede uma frase escrita para ele. Uma alternativa solta não é uma afirmação
export function serveEm(formato: CardFormat, { tipo, alternativas }: Pick<Card, 'tipo' | 'alternativas'>) {
  if (formato === 'flashcards') return true
  if (formato === 'verdadeiro-falso') return [true, false].every((certa) => alternativas.some(temAfirmacao(certa)))
  return tipo === 'alternativas'
}

type DueFilter = { revisoes: CardReviews; escondidos: string[]; today: string }

export function cartoesDoDia(cartoes: Card[], { revisoes, escondidos, today }: DueFilter) {
  return cartoes.filter(
    ({ id, assunto }) => !escondidos.includes(assunto) && situacao(revisoes[id], today) === 'vencido',
  )
}

// Diz, para cada posição da sessão, se a afirmação mostrada será a verdadeira
function sortearVerdadeiras(total: number, sorteio: Random) {
  if (total < MINIMO_PARA_EQUILIBRAR) return Array.from({ length: total }, () => sorteio() < 0.5)
  const minimo = Math.ceil(total * 0.4)
  const maximo = Math.floor(total * 0.6)
  const quantas = minimo + inteiroAte(maximo - minimo + 1, sorteio)
  return embaralhar(
    Array.from({ length: total }, (_, i) => i < quantas),
    sorteio,
  )
}

function afirmacaoMostrada({ alternativas }: Card, verdadeira: boolean, sorteio: Random) {
  const serve = temAfirmacao(verdadeira)
  const indices = alternativas.flatMap((alternativa, i) => (serve(alternativa) ? [i] : []))
  return indices[inteiroAte(indices.length, sorteio)] ?? null
}

type SessionChoice = {
  cartoes: Card[]
  revisoes: CardReviews
  formato: CardFormat
  quantidade: number
  today: string
  sorteio: Random
  prioridade?: (cartao: Card) => number
}

export function montarSessao({
  cartoes,
  revisoes,
  formato,
  quantidade,
  today,
  sorteio,
  prioridade = () => 0,
}: SessionChoice): { deFora: number; items: SessionItem[] } {
  const usaveis = cartoes.filter((cartao: Card) => serveEm(formato, cartao))
  const group = (nome: ReviewStatus) =>
    embaralhar(
      usaveis.filter(({ id }) => situacao(revisoes[id], today) === nome),
      sorteio,
    )
  // A ordenação mantém o sorteio entre cartões de mesma prioridade. Os vencidos não esperam por nível
  const porPrioridade = (list: Card[]) => list.toSorted((a, b) => prioridade(a) - prioridade(b))
  const ordenados = [...group('vencido'), ...porPrioridade(group('new')), ...porPrioridade(group('treino'))]
  const chosenItems = quantidade === 0 ? ordenados : ordenados.slice(0, quantidade)
  const verdadeiras = formato === 'verdadeiro-falso' ? sortearVerdadeiras(chosenItems.length, sorteio) : []

  return {
    deFora: cartoes.length - usaveis.length,
    items: chosenItems.map((cartao, i) => ({
      cartao,
      treino: situacao(revisoes[cartao.id], today) === 'treino',
      ordem: embaralhar(
        cartao.alternativas.map((_, index) => index),
        sorteio,
      ),
      mostrada: formato === 'verdadeiro-falso' ? afirmacaoMostrada(cartao, verdadeiras[i] ?? false, sorteio) : null,
    })),
  }
}
