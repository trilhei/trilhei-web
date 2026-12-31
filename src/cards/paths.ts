import { pendingOf } from '../goals/model'
import { isSolid } from './level'
import data from './paths.json'
import type { Goal } from '../goals/model'
import type { Card } from './model'
import type { CardReviews } from './schedule'

export type Concept = { id: string; assunto: string; tema: string; ajudam: string[] }

export type Path = Omit<(typeof data.trilhas)[number], 'conceitos'> & { conceitos: Concept[] }

export type ConceptStatus = 'new' | 'learning' | 'solid'

// The step of a path, and the theme of a card, are looked up by these two fields
type Theme = Pick<Concept, 'assunto' | 'tema'>

export const conceptById = (id: string): Concept | undefined => data.conceitos.find((concept) => concept.id === id)

const conceitosDe = (ids: string[]) => ids.map(conceptById).filter((concept) => concept !== undefined)

export const PATHS: Path[] = data.trilhas.map((path) => ({ ...path, conceitos: conceitosDe(path.conceitos) }))

export const pathById = (id: string | null | undefined) => PATHS.find((path) => path.id === id)

export function conceptStatus({ assunto, tema }: Theme, cartoes: Card[], revisoes: CardReviews): ConceptStatus {
  const ofTheme = cartoes.filter((cartao) => cartao.assunto === assunto && cartao.tema === tema)
  if (!ofTheme.some(({ id }) => revisoes[id] !== undefined)) return 'new'
  return isSolid(ofTheme, revisoes) ? 'solid' : 'learning'
}

// Whoever follows the path gets the order of their own goal, the same as in Today
type Study = { cartoes: Card[]; revisoes: CardReviews; goal?: Goal | undefined }

export function suggestedConcept({ conceitos }: Path, { cartoes, revisoes, goal }: Study) {
  if (goal === undefined) {
    return conceitos.find((concept) => conceptStatus(concept, cartoes, revisoes) !== 'solid')
  }
  return pendingOf(goal)
    .map(({ conceitoId }) => conceitos.find(({ id }) => id === conceitoId))
    .find((concept) => concept !== undefined)
}

export function missingBasics({ assunto, tema }: Theme, cartoes: Card[], revisoes: CardReviews) {
  const concept = data.conceitos.find((other) => other.assunto === assunto && other.tema === tema)
  if (concept === undefined) return []
  return conceitosDe(concept.ajudam).filter((base) => conceptStatus(base, cartoes, revisoes) !== 'solid')
}

export const pathOfConcept = ({ id }: Pick<Concept, 'id'>) =>
  PATHS.find(({ conceitos }) => conceitos.some((other) => other.id === id))

export const pathAddress = ({ id }: Pick<Path, 'id'>) => `/review/path/${id}`

export function conceptAddress({ id, assunto }: Pick<Concept, 'id' | 'assunto'>, trilhaId: string | null = null) {
  const choice = new URLSearchParams({ concept: id, ...(trilhaId !== null && { path: trilhaId }) })
  return `/review/${assunto}?${choice}`
}
