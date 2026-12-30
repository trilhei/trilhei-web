import { yearIfDifferent, monthAndDay } from '../../lib/dates'
import { countDone } from '../../goals/model'
import { paceSummary } from '../../goals/pace'
import type { Goal, Step } from '../../goals/model'

export const count = (total: number, nome: string) => `${total} ${nome}${total === 1 ? '' : 's'}`

export const dataCurta = (day: string, today: string) => `${monthAndDay(day)}${yearIfDifferent(day, today)}`

export const progress = (etapas: Step[]) => `${countDone(etapas)} of ${count(etapas.length, 'step')}`

export function previsao(goal: Goal, today: string) {
  if (goal.concluidaEm !== null) return 'Completed'
  if (goal.pausada) return 'Paused'
  const resumo = paceSummary(goal, today)
  const end = dataCurta(goal.fimDoPeriodo, today)
  if (resumo === null) return `Until ${end}`
  const endDay = `Ends around ${dataCurta(resumo.endDay, today)}`
  return resumo.endDay > goal.fimDoPeriodo ? `${endDay}, after ${end}` : endDay
}
