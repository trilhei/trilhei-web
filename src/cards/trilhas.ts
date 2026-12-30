import { pendingOf } from '../goals/model'
import { estaFirme } from './nivel'
import dados from './trilhas.json'
import type { Goal } from '../goals/model'
import type { Card } from './model'
import type { CardReviews } from './revisao'

export type Concept = { id: string; assunto: string; tema: string; ajudam: string[] }

export type Path = Omit<(typeof dados.trilhas)[number], 'conceitos'> & { conceitos: Concept[] }

export type ConceptStatus = 'new' | 'aprendendo' | 'firme'

// The step of a path, and the theme of a card, are looked up by these two fields
type Theme = Pick<Concept, 'assunto' | 'tema'>

export const conceitoPorId = (id: string): Concept | undefined => dados.conceitos.find((conceito) => conceito.id === id)

const conceitosDe = (ids: string[]) => ids.map(conceitoPorId).filter((conceito) => conceito !== undefined)

export const TRILHAS: Path[] = dados.trilhas.map((trilha) => ({ ...trilha, conceitos: conceitosDe(trilha.conceitos) }))

export const trilhaPorId = (id: string | null | undefined) => TRILHAS.find((trilha) => trilha.id === id)

export function situacaoDoConceito({ assunto, tema }: Theme, cartoes: Card[], revisoes: CardReviews): ConceptStatus {
  const doTema = cartoes.filter((cartao: Card) => cartao.assunto === assunto && cartao.tema === tema)
  if (!doTema.some(({ id }) => revisoes[id] !== undefined)) return 'new'
  return estaFirme(doTema, revisoes) ? 'firme' : 'aprendendo'
}

// Quem segue a trilha recebe a ordem da própria meta, a mesma de Today
type Study = { cartoes: Card[]; revisoes: CardReviews; goal?: Goal | undefined }

export function conceitoSugerido({ conceitos }: Path, { cartoes, revisoes, goal }: Study) {
  if (goal === undefined) {
    return conceitos.find((conceito) => situacaoDoConceito(conceito, cartoes, revisoes) !== 'firme')
  }
  return pendingOf(goal)
    .map(({ conceitoId }) => conceitos.find(({ id }) => id === conceitoId))
    .find((conceito) => conceito !== undefined)
}

export function basesQueFaltam({ assunto, tema }: Theme, cartoes: Card[], revisoes: CardReviews) {
  const conceito = dados.conceitos.find((outro) => outro.assunto === assunto && outro.tema === tema)
  if (conceito === undefined) return []
  return conceitosDe(conceito.ajudam).filter((base) => situacaoDoConceito(base, cartoes, revisoes) !== 'firme')
}

export const trilhaDoConceito = ({ id }: Pick<Concept, 'id'>) =>
  TRILHAS.find(({ conceitos }) => conceitos.some((outro) => outro.id === id))

export const enderecoDaTrilha = ({ id }: Pick<Path, 'id'>) => `/review/path/${id}`

export function enderecoDoConceito({ id, assunto }: Pick<Concept, 'id' | 'assunto'>, trilhaId: string | null = null) {
  const escolha = new URLSearchParams({ concept: id, ...(trilhaId !== null && { path: trilhaId }) })
  return `/review/${assunto}?${escolha}`
}
