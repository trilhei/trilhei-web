import { isInToday } from '../tasks/today'
import { stepTaskId } from './taskLink'
import { addDays } from '../lib/dates'
import { weekdayOf, stepsOf, endOfWeek, pendingOf } from './model'
import type { Task } from '../tasks/model'
import type { Goal, Pace } from './model'

const NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONDAY_TO_SUNDAY = [1, 2, 3, 4, 5, 6, 0]

// The pace that is worth today: none for a goal that is paused or done
const activePace = ({ pace, paused, completedAt }: Goal) => (paused || completedAt !== null ? null : pace)

const doneOnDay = (goal: Goal, day: string) => stepsOf(goal).filter(({ doneDate }) => doneDate === day).length

function withStatus(goal: Goal, tasks: Task[], today: string) {
  const byId = new Map(tasks.map((task) => [task.id, task]))
  return pendingOf(goal).map((step) => {
    const task = byId.get(stepTaskId(step.id))
    return { step, aberta: task !== undefined, inToday: task !== undefined && isInToday(task, today) }
  })
}

export function waitsForToday(goal: Goal, today: string) {
  if (!activePace(goal)?.days.includes(weekdayOf(today))) return false
  // Also covers a clock that went back: a day already served is not repeated
  return goal.lastDate === null || goal.lastDate < today
}

export function dailySteps(goal: Goal, tasks: Task[], today: string) {
  if (goal.pace === null || !waitsForToday(goal, today)) return []
  const slots = Math.max(0, goal.pace.perDay - doneOnDay(goal, today))
  const pending = withStatus(goal, tasks, today)
  return [
    ...pending.filter(({ inToday }) => inToday),
    ...pending.filter(({ aberta, inToday }) => aberta && !inToday),
    ...pending.filter(({ aberta }) => !aberta),
  ]
    .slice(0, slots)
    .map(({ step }) => step)
}

export const nextStep = (goal: Goal, tasks: Task[], today: string) =>
  withStatus(goal, tasks, today).find(({ inToday }) => !inToday)?.step

export function forecast(goal: Goal, today: string) {
  const plannedDays = new Map<string, string>()
  const pace = activePace(goal)
  if (pace === null) return plannedDays
  let day = today
  let slots = pace.perDay - doneOnDay(goal, today)
  for (const { id } of pendingOf(goal)) {
    while (slots <= 0 || !pace.days.includes(weekdayOf(day))) {
      day = addDays(day, 1)
      slots = pace.perDay
    }
    plannedDays.set(id, day)
    slots -= 1
  }
  return plannedDays
}

export function paceSummary(goal: Goal, today: string) {
  const days = [...forecast(goal, today).values()]
  const endDay = days.at(-1)
  if (endDay === undefined) return null
  const sunday = endOfWeek(today)
  const monday = addDays(sunday, -6)
  const doneItems = stepsOf(goal).filter(
    ({ doneDate }) => doneDate !== null && doneDate >= monday && doneDate <= sunday,
  )
  return { inWeek: doneItems.length + days.filter((day) => day <= sunday).length, endDay }
}

function dayNames(days: number[]) {
  const inOrder = MONDAY_TO_SUNDAY.filter((day) => days.includes(day))
  if (inOrder.length === 7) return 'every day'
  if (inOrder.join() === '1,2,3,4,5') return 'Mon to Fri'
  return inOrder.map((day) => NAMES[day]).join(', ')
}

export function paceText(pace: Pace | null) {
  if (pace === null) return 'No daily pace'
  return `${pace.perDay} ${pace.perDay === 1 ? 'step' : 'steps'} a day, ${dayNames(pace.days)}`
}
