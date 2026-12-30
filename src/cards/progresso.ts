import { STAGES, situacao } from './revisao'
import type { Card } from './model'
import type { CardReview, CardReviews } from './revisao'

type LearningStage = 'newItems' | 'aprendendo' | 'firmando' | 'dominados'

export type ThemeProgress = Record<LearningStage, number> & {
  nome: string
  paraHoje: number
  proxima: string | null
  acerto: number | null
}

const ATE_APRENDENDO = 3
const ATE_FIRMANDO = 15

function etapaDe(record: CardReview | undefined): LearningStage {
  if (record === undefined) return 'newItems'
  const dias = STAGES[record.passo] ?? STAGES[0]
  if (dias <= ATE_APRENDENDO) return 'aprendendo'
  return dias <= ATE_FIRMANDO ? 'firmando' : 'dominados'
}

const sumOf = (records: CardReview[], campo: 'vezes' | 'erros') =>
  records.reduce((total, record) => total + record[campo], 0)

function resumir(nome: string, cartoes: Card[], revisoes: CardReviews, today: string): ThemeProgress {
  const records = cartoes.map(({ id }) => revisoes[id])
  const respondidos = records.filter((record) => record !== undefined)
  const vezes = sumOf(respondidos, 'vezes')
  const futuras = respondidos.map(({ proxima }) => proxima).filter((day) => day > today)
  const etapas = { newItems: 0, aprendendo: 0, firmando: 0, dominados: 0 }
  for (const record of records) etapas[etapaDe(record)]++
  return {
    nome,
    paraHoje: respondidos.filter((record: CardReview | undefined) => situacao(record, today) === 'vencido').length,
    proxima: futuras.toSorted()[0] ?? null,
    acerto: vezes === 0 ? null : (vezes - sumOf(respondidos, 'erros')) / vezes,
    ...etapas,
  }
}

// `chave` é "tema" ou "assunto". O primeiro da lista com cartões para hoje é a sugestão do que rever
export function progressoPor(key: 'tema' | 'assunto', cartoes: Card[], revisoes: CardReviews, today: string) {
  const nomes = [...new Set(cartoes.map((cartao: Card) => cartao[key]))]
  return nomes
    .map((nome) =>
      resumir(
        nome,
        cartoes.filter((cartao: Card) => cartao[key] === nome),
        revisoes,
        today,
      ),
    )
    .sort((a, b) => b.paraHoje - a.paraHoje || (a.paraHoje > 0 ? (a.acerto ?? 0) - (b.acerto ?? 0) : 0))
}
