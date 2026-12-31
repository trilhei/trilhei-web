import { pendingOf } from '../goals/model'
import { isSolid } from './level'
import data from './paths.json'
import type { Goal } from '../goals/model'
import type { Language } from '../language/languages'
import type { Card } from './model'
import type { CardReviews } from './schedule'

export type Concept = { id: string; topic: string; theme: string; basics: string[] }

// `name` fica em inglês, e `namePt`, em português
export type Path = Omit<(typeof data.paths)[number], 'concepts'> & { concepts: Concept[] }

export type ConceptStatus = 'new' | 'learning' | 'solid'

// A etapa de uma trilha e o tema de um cartão são procurados por estes dois campos
type Theme = Pick<Concept, 'topic' | 'theme'>

export const conceptById = (id: string): Concept | undefined => data.concepts.find((concept) => concept.id === id)

const conceptsOf = (ids: string[]) => ids.map(conceptById).filter((concept) => concept !== undefined)

export const PATHS: Path[] = data.paths.map((path) => ({ ...path, concepts: conceptsOf(path.concepts) }))

export const pathById = (id: string | null | undefined) => PATHS.find((path) => path.id === id)

export const pathName = ({ name, namePt }: Pick<Path, 'name' | 'namePt'>, language: Language) =>
  language === 'pt' ? namePt : name

export function conceptStatus({ topic, theme }: Theme, cards: Card[], cardReviews: CardReviews): ConceptStatus {
  const ofTheme = cards.filter((card) => card.topic === topic && card.theme === theme)
  if (!ofTheme.some(({ id }) => cardReviews[id] !== undefined)) return 'new'
  return isSolid(ofTheme, cardReviews) ? 'solid' : 'learning'
}

// Quem segue a trilha recebe a ordem da própria meta, a mesma de Today
type Study = { cards: Card[]; cardReviews: CardReviews; goal?: Goal | undefined }

export function suggestedConcept({ concepts }: Path, { cards, cardReviews, goal }: Study) {
  if (goal === undefined) {
    return concepts.find((concept) => conceptStatus(concept, cards, cardReviews) !== 'solid')
  }
  return pendingOf(goal)
    .map(({ conceptId }) => concepts.find(({ id }) => id === conceptId))
    .find((concept) => concept !== undefined)
}

export function missingBasics({ topic, theme }: Theme, cards: Card[], cardReviews: CardReviews) {
  const concept = data.concepts.find((other) => other.topic === topic && other.theme === theme)
  if (concept === undefined) return []
  return conceptsOf(concept.basics).filter((base) => conceptStatus(base, cards, cardReviews) !== 'solid')
}

export const pathOfConcept = ({ id }: Pick<Concept, 'id'>) =>
  PATHS.find(({ concepts }) => concepts.some((other) => other.id === id))

export const pathAddress = ({ id }: Pick<Path, 'id'>) => `/review/path/${id}`

export function conceptAddress({ id, topic }: Pick<Concept, 'id' | 'topic'>, pathId: string | null = null) {
  const choice = new URLSearchParams({ concept: id, ...(pathId !== null && { path: pathId }) })
  return `/review/${topic}?${choice}`
}
