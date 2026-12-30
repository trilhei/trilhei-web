import { addDays } from '../lib/dates'
import { stepsOf, endOfWeek } from './model'
import { forecast } from './pace'
import type { Goal } from './model'

export type CalendarStep = { id: string; title: string; goal: string }

type StepsOfDay = { doneItems: CalendarStep[]; planned: CalendarStep[] }

export type CalendarDay = StepsOfDay & { day: string; ofMonth: boolean }

export function buildMonth(goals: Goal[], month: string, today: string) {
  const perDay = new Map<string, StepsOfDay>()
  const note = (day: string, type: keyof StepsOfDay, item: CalendarStep) => {
    const ofDay = perDay.get(day) ?? { doneItems: [], planned: [] }
    ofDay[type].push(item)
    perDay.set(day, ofDay)
  }

  for (const goal of goals) {
    const plannedDays = forecast(goal, today)
    for (const { id, title, doneDate } of stepsOf(goal)) {
      const item = { id, title, goal: goal.name }
      const planned = plannedDays.get(id)
      if (doneDate !== null) note(doneDate, 'doneItems', item)
      else if (planned !== undefined) note(planned, 'planned', item)
    }
  }

  const weeks: CalendarDay[][] = []
  let day = addDays(endOfWeek(`${month}-01`), -6)
  do {
    weeks.push(
      Array.from({ length: 7 }, (_, index) => {
        const current = addDays(day, index)
        return {
          day: current,
          ofMonth: current.startsWith(month),
          ...(perDay.get(current) ?? { doneItems: [], planned: [] }),
        }
      }),
    )
    day = addDays(day, 7)
  } while (day.startsWith(month))
  return weeks
}
