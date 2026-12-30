import { daysBetween } from '../lib/dates'
import { FORMATOS } from './model'

const inteiro = (value) => Number.isInteger(value) && value >= 0

export function criarResposta(cartao, registro, { certo, formato, today, now, ms }) {
  return {
    cartao,
    em: new Date(now).toISOString(),
    certo,
    formato,
    // O relógio do aparelho pode ter voltado desde a última revisão
    dias: registro === undefined ? null : Math.max(0, daysBetween(registro.ultima, today)),
    ms: Math.round(ms),
  }
}

function ehResposta(raw) {
  return (
    typeof raw === 'object' &&
    raw !== null &&
    typeof raw.cartao === 'string' &&
    raw.cartao !== '' &&
    typeof raw.em === 'string' &&
    !Number.isNaN(Date.parse(raw.em)) &&
    typeof raw.certo === 'boolean' &&
    FORMATOS.includes(raw.formato) &&
    (raw.dias === null || inteiro(raw.dias)) &&
    inteiro(raw.ms)
  )
}

export function normalizarRespostas(raw) {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(ehResposta)
    .map(({ cartao, em, certo, formato, dias, ms }) => ({ cartao, em, certo, formato, dias, ms }))
}

const chaveDe = ({ cartao, em }) => `${cartao} ${em}`

export function juntarRespostas(atuais, novas) {
  const porChave = new Map(atuais.map((resposta) => [chaveDe(resposta), resposta]))
  for (const resposta of novas) {
    if (!porChave.has(chaveDe(resposta))) porChave.set(chaveDe(resposta), resposta)
  }
  return porChave.size === atuais.length ? atuais : [...porChave.values()]
}
