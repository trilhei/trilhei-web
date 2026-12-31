import type { CardLevel } from '../../cards/model'
import type { ConceptStatus } from '../../cards/paths'

export const LEVEL_NAMES: Record<CardLevel, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
}

// Um conceito novo não tem palavra na tela
export const STATUS_NAMES: Record<ConceptStatus, string> = { new: '', learning: 'Learning', solid: 'Solid' }

export const FIELD =
  'min-h-10 w-full min-w-0 cursor-pointer rounded-xl border-r-8 border-transparent bg-fundo px-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta'

// Nome usado no endereço: /review/all
export const ALL_TOPICS = 'all'

// E /review/today, com os cartões vencidos de todos os assuntos
export const DAILY_REVIEW = 'today'

// E /review/blanks, com os exercícios vencidos de todos os assuntos
export const DAILY_BLANKS = 'blanks'

export const countBlanks = (total: number) => `${total} ${total === 1 ? 'blank' : 'blanks'}`

export const countCards = (total: number) => `${total} ${total === 1 ? 'card' : 'cards'}`
