import { yearIfDifferent, monthAndDay } from '../../lib/dates'
import { contarFeitas } from '../../metas/model'
import { resumoDoRitmo } from '../../metas/ritmo'

export const contar = (total, nome) => `${total} ${nome}${total === 1 ? '' : 's'}`

export const dataCurta = (day, today) => `${monthAndDay(day)}${yearIfDifferent(day, today)}`

export const progresso = (etapas) => `${contarFeitas(etapas)} of ${contar(etapas.length, 'step')}`

export function previsao(meta, today) {
  if (meta.concluidaEm !== null) return 'Completed'
  if (meta.pausada) return 'Paused'
  const resumo = resumoDoRitmo(meta, today)
  const fim = dataCurta(meta.fimDoPeriodo, today)
  if (resumo === null) return `Until ${fim}`
  const termino = `Ends around ${dataCurta(resumo.termino, today)}`
  return resumo.termino > meta.fimDoPeriodo ? `${termino}, after ${fim}` : termino
}
