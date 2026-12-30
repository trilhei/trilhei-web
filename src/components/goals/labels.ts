import { yearIfDifferent, monthAndDay } from '../../lib/dates'
import { countDone } from '../../goals/model'
import { paceSummary } from '../../goals/pace'
import type { Goal, Step } from '../../goals/model'

export const count = (total: number, nome: string) => `${total} ${nome}${total === 1 ? '' : 's'}`

export const shortDate = (day: string, today: string) => `${monthAndDay(day)}${yearIfDifferent(day, today)}`

export const progress = (etapas: Step[]) => `${countDone(etapas)} of ${count(etapas.length, 'step')}`

export function endText(goal: Goal, today: string) {
  if (goal.concluidaEm !== null) return 'Completed'
  if (goal.pausada) return 'Paused'
  const summary = paceSummary(goal, today)
  const end = shortDate(goal.fimDoPeriodo, today)
  if (summary === null) return `Until ${end}`
  const endDay = `Ends around ${shortDate(summary.endDay, today)}`
  return summary.endDay > goal.fimDoPeriodo ? `${endDay}, after ${end}` : endDay
}
