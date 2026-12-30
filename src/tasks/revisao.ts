import { PASSOS } from '../cards/revisao'
import { addDays } from '../lib/dates'
import { LIMITES, criarTarefa } from './model'
import type { ReviewInterval } from '../cards/revisao'
import type { Task } from './model'

const PREFIXO = 'Review: '
const AMANHA: ReviewInterval = 1

// A primeira opção é a sugestão. Lista vazia quer dizer que a sequência acabou
export function opcoesDeRevisao({ reviewDays }: Pick<Task, 'reviewDays'>): ReviewInterval[] {
  const passo = reviewDays === null ? 0 : PASSOS.indexOf(reviewDays) + 1
  if (passo === PASSOS.length) return []
  return [...new Set([PASSOS[passo], AMANHA, PASSOS[passo + 1]])].filter((dias) => dias !== undefined)
}

function tituloDaRevisao(title: string) {
  const original = title.startsWith(PREFIXO) ? title.slice(PREFIXO.length) : title
  // O corte pode cair no meio de um emoji, que ocupa duas posições
  return `${PREFIXO}${original}`.slice(0, LIMITES.titulo).replace(/[\uD800-\uDBFF]$/, '')
}

export type NewReview = { id: string; dias: ReviewInterval; today: string; now: string }

export function criarRevisao(task: Task, { id, dias, today, now }: NewReview) {
  return criarTarefa(tituloDaRevisao(task.title), task.description, now, id, {
    dueDate: addDays(today, dias),
    study: true,
    reviewDays: dias,
  })
}
