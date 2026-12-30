import { yearIfDifferent, monthAndDay } from '../../lib/dates'
import { countDone } from '../../goals/model'
import { paceSummary } from '../../goals/pace'

export const contar = (total, nome) => `${total} ${nome}${total === 1 ? '' : 's'}`

export const dataCurta = (day, today) => `${monthAndDay(day)}${yearIfDifferent(day, today)}`

export const progresso = (etapas) => `${countDone(etapas)} of ${contar(etapas.length, 'step')}`

export function previsao(goal, today) {
  if (goal.concluidaEm !== null) return 'Completed'
  if (goal.pausada) return 'Paused'
  const resumo = paceSummary(goal, today)
  const end = dataCurta(goal.fimDoPeriodo, today)
  if (resumo === null) return `Until ${end}`
  const endDay = `Ends around ${dataCurta(resumo.endDay, today)}`
  return resumo.endDay > goal.fimDoPeriodo ? `${endDay}, after ${end}` : endDay
}
