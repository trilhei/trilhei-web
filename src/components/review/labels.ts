import type { CardLevel } from '../../cards/model'
import type { ConceptStatus } from '../../cards/paths'

export const LEVEL_NAMES: Record<CardLevel, string> = {
  iniciante: 'Beginner',
  intermediario: 'Intermediate',
  avancado: 'Advanced',
}

// A new concept has no word on the screen
export const STATUS_NAMES: Record<ConceptStatus, string> = { new: '', learning: 'Learning', solid: 'Solid' }

export const FIELD =
  'min-h-10 w-full min-w-0 cursor-pointer rounded-xl border-r-8 border-transparent bg-fundo px-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta'

// Name used in the address: /review/all
export const ALL_TOPICS = 'all'

// And /review/today, with the due cards of every topic
export const DAILY_REVIEW = 'today'

export const countCards = (total: number) => `${total} ${total === 1 ? 'card' : 'cards'}`
