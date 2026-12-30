import { isInToday } from '../tasks/today'
import { stepTaskId } from './taskLink'
import { addDays } from '../lib/dates'
import { weekdayOf, stepsOf, endOfWeek, pendingOf } from './model'
import type { Task } from '../tasks/model'
import type { Goal, Pace } from './model'

const NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONDAY_TO_SUNDAY = [1, 2, 3, 4, 5, 6, 0]

// The pace that is worth today: none for a goal that is paused or done
const ritmoAtivo = ({ ritmo, pausada, concluidaEm }: Goal) => (pausada || concluidaEm !== null ? null : ritmo)

const doneOnDay = (goal: Goal, day: string) => stepsOf(goal).filter(({ feitaEm }) => feitaEm === day).length

function withStatus(goal: Goal, tasks: Task[], today: string) {
  const byId = new Map(tasks.map((task) => [task.id, task]))
  return pendingOf(goal).map((step) => {
    const task = byId.get(stepTaskId(step.id))
    return { step, aberta: task !== undefined, inToday: task !== undefined && isInToday(task, today) }
  })
}

export function waitsForToday(goal: Goal, today: string) {
  if (!ritmoAtivo(goal)?.dias.includes(weekdayOf(today))) return false
  // Also covers a clock that went back: a day already served is not repeated
  return goal.ultimoDia === null || goal.ultimoDia < today
}

export function dailySteps(goal: Goal, tasks: Task[], today: string) {
  if (goal.ritmo === null || !waitsForToday(goal, today)) return []
  const slots = Math.max(0, goal.ritmo.porDia - doneOnDay(goal, today))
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
  const ritmo = ritmoAtivo(goal)
  if (ritmo === null) return plannedDays
  let day = today
  let slots = ritmo.porDia - doneOnDay(goal, today)
  for (const { id } of pendingOf(goal)) {
    while (slots <= 0 || !ritmo.dias.includes(weekdayOf(day))) {
      day = addDays(day, 1)
      slots = ritmo.porDia
    }
    plannedDays.set(id, day)
    slots -= 1
  }
  return plannedDays
}

export function paceSummary(goal: Goal, today: string) {
  const dias = [...forecast(goal, today).values()]
  const endDay = dias.at(-1)
  if (endDay === undefined) return null
  const sunday = endOfWeek(today)
  const monday = addDays(sunday, -6)
  const doneItems = stepsOf(goal).filter(({ feitaEm }) => feitaEm !== null && feitaEm >= monday && feitaEm <= sunday)
  return { inWeek: doneItems.length + dias.filter((day) => day <= sunday).length, endDay }
}

function dayNames(dias: number[]) {
  const inOrder = MONDAY_TO_SUNDAY.filter((day) => dias.includes(day))
  if (inOrder.length === 7) return 'every day'
  if (inOrder.join() === '1,2,3,4,5') return 'Mon to Fri'
  return inOrder.map((day) => NAMES[day]).join(', ')
}

export function paceText(ritmo: Pace | null) {
  if (ritmo === null) return 'No daily pace'
  return `${ritmo.porDia} ${ritmo.porDia === 1 ? 'step' : 'steps'} a day, ${dayNames(ritmo.dias)}`
}
