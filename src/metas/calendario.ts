import { addDays } from '../lib/dates'
import { etapasDe, fimDaSemana } from './model'
import { prever } from './ritmo'
import type { Goal } from './model'

export type CalendarStep = { id: string; titulo: string; meta: string }

type StepsOfDay = { feitas: CalendarStep[]; previstas: CalendarStep[] }

export type CalendarDay = StepsOfDay & { day: string; doMes: boolean }

export function montarMes(metas: Goal[], mes: string, today: string) {
  const porDia = new Map<string, StepsOfDay>()
  const anotar = (day: string, tipo: keyof StepsOfDay, item: CalendarStep) => {
    const doDia = porDia.get(day) ?? { feitas: [], previstas: [] }
    doDia[tipo].push(item)
    porDia.set(day, doDia)
  }

  for (const meta of metas) {
    const plannedDays = prever(meta, today)
    for (const { id, titulo, feitaEm } of etapasDe(meta)) {
      const item = { id, titulo, meta: meta.nome }
      const previsto = plannedDays.get(id)
      if (feitaEm !== null) anotar(feitaEm, 'feitas', item)
      else if (previsto !== undefined) anotar(previsto, 'previstas', item)
    }
  }

  const semanas: CalendarDay[][] = []
  let day = addDays(fimDaSemana(`${mes}-01`), -6)
  do {
    semanas.push(
      Array.from({ length: 7 }, (_, indice) => {
        const atual = addDays(day, indice)
        return { day: atual, doMes: atual.startsWith(mes), ...(porDia.get(atual) ?? { feitas: [], previstas: [] }) }
      }),
    )
    day = addDays(day, 7)
  } while (day.startsWith(mes))
  return semanas
}
