import { addDays } from '../lib/dates'
import { stepsOf, endOfWeek } from './model'
import { forecast } from './pace'
import type { Goal } from './model'

export type CalendarStep = { id: string; titulo: string; goal: string }

type StepsOfDay = { doneItems: CalendarStep[]; planned: CalendarStep[] }

export type CalendarDay = StepsOfDay & { day: string; ofMonth: boolean }

export function buildMonth(metas: Goal[], mes: string, today: string) {
  const porDia = new Map<string, StepsOfDay>()
  const note = (day: string, tipo: keyof StepsOfDay, item: CalendarStep) => {
    const ofDay = porDia.get(day) ?? { doneItems: [], planned: [] }
    ofDay[tipo].push(item)
    porDia.set(day, ofDay)
  }

  for (const goal of metas) {
    const plannedDays = forecast(goal, today)
    for (const { id, titulo, feitaEm } of stepsOf(goal)) {
      const item = { id, titulo, goal: goal.nome }
      const previsto = plannedDays.get(id)
      if (feitaEm !== null) note(feitaEm, 'doneItems', item)
      else if (previsto !== undefined) note(previsto, 'planned', item)
    }
  }

  const weeks: CalendarDay[][] = []
  let day = addDays(endOfWeek(`${mes}-01`), -6)
  do {
    weeks.push(
      Array.from({ length: 7 }, (_, index) => {
        const current = addDays(day, index)
        return {
          day: current,
          ofMonth: current.startsWith(mes),
          ...(porDia.get(current) ?? { doneItems: [], planned: [] }),
        }
      }),
    )
    day = addDays(day, 7)
  } while (day.startsWith(mes))
  return weeks
}
