import { NIVEIS } from './model'
import { nivelDe } from './sessao'
import type { Card, CardLevel, CardLevels } from './model'
import type { CardReview, CardReviews } from './revisao'

const MINIMO_DE_RESPOSTAS = 5
const ACERTO_PARA_AVANCAR = 0.8

// O passo volta a zero no erro, então acima de zero a última revisão foi um acerto
const acertouPorUltimo = ({ passo }: CardReview) => passo > 0

export function estaFirme(cartoes: Card[], revisoes: CardReviews) {
  const respondidos = cartoes.map(({ id }) => revisoes[id]).filter((record) => record !== undefined)
  if (respondidos.length < Math.min(MINIMO_DE_RESPOSTAS, cartoes.length)) return false
  return respondidos.filter(acertouPorUltimo).length >= respondidos.length * ACERTO_PARA_AVANCAR
}

// Um nível sem cartões conta como firme, para não prender a pessoa nele
export function nivelAtual(cartoesDoAssunto: Card[], revisoes: CardReviews, niveis: CardLevels) {
  const doNivel = (nivel: CardLevel) => cartoesDoAssunto.filter((cartao: Card) => nivelDe(cartao, niveis) === nivel)
  return NIVEIS.find((nivel) => !estaFirme(doNivel(nivel), revisoes)) ?? 'avancado'
}

// Quanto menor, antes: o nível atual, os mais difíceis e, por fim, os mais fáceis
export function prioridadePorNivel(cartoes: Card[], revisoes: CardReviews, niveis: CardLevels) {
  const assuntos = [...new Set(cartoes.map(({ assunto }) => assunto))]
  const posicaoAtual = (id: string) =>
    NIVEIS.indexOf(
      nivelAtual(
        cartoes.filter(({ assunto }) => assunto === id),
        revisoes,
        niveis,
      ),
    )
  const currentItems = new Map(assuntos.map((id) => [id, posicaoAtual(id)]))
  return (cartao: Card) => {
    const nivel = nivelDe(cartao, niveis)
    if (nivel === null) return NIVEIS.length
    const posicao = NIVEIS.indexOf(nivel)
    const current = currentItems.get(cartao.assunto) ?? 0
    return posicao >= current ? posicao - current : NIVEIS.length - posicao - 1
  }
}
