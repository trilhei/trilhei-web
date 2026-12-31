import { yearIfDifferent, monthAndDay } from '../../lib/dates'
import { countDone } from '../../goals/model'
import { paceSummary } from '../../goals/pace'
import type { Goal, Step } from '../../goals/model'
import type { Texts } from '../../language/en'

export const shortDate = (day: string, today: string, locale: string) =>
  `${monthAndDay(day, locale)}${yearIfDifferent(day, today, locale)}`

export const progress = (steps: Step[], t: Texts) => t.goals.progress(countDone(steps), steps.length)

export function endText(goal: Goal, today: string, t: Texts, locale: string) {
  if (goal.completedAt !== null) return t.common.completed
  if (goal.paused) return t.common.paused
  const summary = paceSummary(goal, today)
  const end = shortDate(goal.endDate, today, locale)
  if (summary === null) return t.goals.until(end)
  const endDay = shortDate(summary.endDay, today, locale)
  return summary.endDay > goal.endDate ? t.goals.endsLate(endDay, end) : t.goals.endsAround(endDay)
}
