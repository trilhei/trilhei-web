import { PASSOS } from '../cards/revisao'
import { addDays } from '../lib/dates'
import { LIMITES, criarTarefa } from './model'

const PREFIXO = 'Review: '
const AMANHA = 1

// A primeira opção é a sugestão. Lista vazia quer dizer que a sequência acabou
export function opcoesDeRevisao({ reviewDays }) {
  const passo = PASSOS.indexOf(reviewDays) + 1
  if (passo === PASSOS.length) return []
  return [...new Set([PASSOS[passo], AMANHA, PASSOS[passo + 1]])].filter((dias) => dias !== undefined)
}

function tituloDaRevisao(title) {
  const original = title.startsWith(PREFIXO) ? title.slice(PREFIXO.length) : title
  // O corte pode cair no meio de um emoji, que ocupa duas posições
  return `${PREFIXO}${original}`.slice(0, LIMITES.titulo).replace(/[\uD800-\uDBFF]$/, '')
}

export function criarRevisao(task, { id, dias, today, now }) {
  return criarTarefa(tituloDaRevisao(task.title), task.description, now, id, {
    dueDate: addDays(today, dias),
    study: true,
    reviewDays: dias,
  })
}
