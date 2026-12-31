import { yearIfDifferent, dayOf, monthAndDay, msOfDay, addDays } from '../lib/dates'

import type { Texts } from '../language/en'
import type { Task } from './model'

export const REPETITIONS = ['daily', 'weekdays', 'weekly', 'monthly'] as const

export type Repetition = (typeof REPETITIONS)[number]

const dayOfMonth = (day: string) => Number(day.slice(8, 10))

const weekdayOf = (day: string) => new Date(msOfDay(day)).getUTCDay()

// O dia em que a rotina acontece. Adiar só muda o prazo, e a próxima volta para este dia
export function routineDay(repeat: Repetition | null, dueDate: string | null) {
  return {
    repeatDay: repeat === 'monthly' && dueDate !== null ? dayOfMonth(dueDate) : null,
    repeatWeekday: repeat === 'weekly' && dueDate !== null ? weekdayOf(dueDate) : null,
  }
}

export function isDueByToday(task: Pick<Task, 'dueDate'>, today: string) {
  return task.dueDate !== null && task.dueDate <= today
}

export function dueText(day: string, today: string, t: Texts, locale: string) {
  if (day === today) return t.tasks.dueToday
  return t.tasks.due(`${monthAndDay(day, locale)}${yearIfDifferent(day, today, locale)}`)
}

export function dueBadge(task: Pick<Task, 'dueDate' | 'completed'>, today: string, t: Texts, locale: string) {
  if (!task.dueDate || task.completed) return null
  const overdue = task.dueDate < today
  return { text: overdue ? t.tasks.overdue : dueText(task.dueDate, today, t, locale), overdue }
}

function nextWeekday(day: string): string {
  const following = addDays(day, 1)
  const onWeekend = [0, 6].includes(weekdayOf(following))
  return onWeekend ? nextWeekday(following) : following
}

function nextMonth(reference: string, wantedDay: number) {
  const year = Number(reference.slice(0, 4))
  const month = Number(reference.slice(5, 7))
  const inMonth = (offset: number) => {
    const last = new Date(Date.UTC(year, month + offset, 0)).getUTCDate()
    return dayOf(Date.UTC(year, month - 1 + offset, Math.min(wantedDay, last)))
  }
  return inMonth(0) > reference ? inMonth(0) : inMonth(1)
}

type Routine = Pick<Task, 'dueDate' | 'repeat'> & Partial<Pick<Task, 'repeatDay' | 'repeatWeekday'>>

export function nextDate({ dueDate, repeat, repeatDay, repeatWeekday }: Routine, today: string) {
  if (dueDate === null) return null
  const reference = dueDate > today ? dueDate : today
  switch (repeat) {
    case 'daily':
      return addDays(reference, 1)
    case 'weekdays':
      return nextWeekday(reference)
    case 'weekly': {
      const missingItems = (repeatWeekday ?? weekdayOf(dueDate)) - weekdayOf(reference)
      return addDays(reference, missingItems > 0 ? missingItems : missingItems + 7)
    }
    case 'monthly':
      return nextMonth(reference, repeatDay ?? dayOfMonth(dueDate))
    default:
      return null
  }
}
