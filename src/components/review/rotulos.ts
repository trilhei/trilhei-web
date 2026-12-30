import type { CardLevel } from '../../cards/model'
import type { ConceptStatus } from '../../cards/paths'

export const NOMES_DOS_NIVEIS: Record<CardLevel, string> = {
  iniciante: 'Beginner',
  intermediario: 'Intermediate',
  avancado: 'Advanced',
}

// O conceito novo não tem palavra na tela
export const NOMES_DAS_SITUACOES: Record<ConceptStatus, string> = { new: '', learning: 'Learning', firme: 'Solid' }

export const CAMPO =
  'min-h-10 w-full min-w-0 cursor-pointer rounded-xl border-r-8 border-transparent bg-fundo px-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta'

// Nome usado no endereço: /review/all
export const TODOS_OS_ASSUNTOS = 'all'

// E /review/today, com os vencidos de todos os assuntos
export const REVISAO_DO_DIA = 'today'

export const contarCartoes = (total: number) => `${total} ${total === 1 ? 'card' : 'cards'}`
