import { yearIfDifferent, monthAndDay } from '../../lib/dates'
import { countDone } from '../../goals/model'
import { paceSummary } from '../../goals/pace'
import type { Goal, Step } from '../../goals/model'

export const count = (total: number, name: string) => `${total} ${name}${total === 1 ? '' : 's'}`

export const shortDate = (day: string, today: string) => `${monthAndDay(day)}${yearIfDifferent(day, today)}`

export const progress = (steps: Step[]) => `${countDone(steps)} of ${count(steps.length, 'step')}`

export function endText(goal: Goal, today: string) {
  if (goal.completedAt !== null) return 'Completed'
  if (goal.paused) return 'Paused'
  const summary = paceSummary(goal, today)
  const end = shortDate(goal.endDate, today)
  if (summary === null) return `Until ${end}`
  const endDay = `Ends around ${shortDate(summary.endDay, today)}`
  return summary.endDay > goal.endDate ? `${endDay}, after ${end}` : endDay
}
