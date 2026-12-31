import { REVIEW } from './reviewFocus'
import { dayOf, localDay, msOfDay } from '../lib/dates'
import type { Texts } from '../language/en'
import type { Task } from '../tasks/model'
import type { FocusSession } from './focuses'

type WeekGroup = { title: string; review: boolean; tasks: Task[]; focusSessions: FocusSession[] }

const DAY_MS = 24 * 60 * 60 * 1000

export function weekDays(day: string, offset = 0) {
  const ms = msOfDay(day)
  const sinceMonday = (new Date(ms).getUTCDay() + 6) % 7
  const monday = ms + (offset * 7 - sinceMonday) * DAY_MS
  return Array.from({ length: 7 }, (_, index) => dayOf(monday + index * DAY_MS))
}

const sumOf = <T>(items: T[], value: (item: T) => number) => items.reduce((total, item) => total + value(item), 0)

const focusDay = (focus: FocusSession) => localDay(Date.parse(focus.at))

const completedIn = (task: Task, days: string[]) =>
  task.completed && task.completedAt !== null && days.includes(localDay(Date.parse(task.completedAt)))

export function minutesPerDay(focusSessions: FocusSession[], days: string[]) {
  return days.map((day) =>
    sumOf(
      focusSessions.filter((focus) => focusDay(focus) === day),
      ({ minutes }) => minutes,
    ),
  )
}

function row({ title, review, tasks, focusSessions }: WeekGroup, days: string[]) {
  const existing = new Set(tasks.map(({ id }) => id))
  const ofDeleted = focusSessions.filter(({ taskId }) => !existing.has(taskId)).length
  return {
    title,
    review,
    times: tasks.filter((task) => completedIn(task, days)).length,
    minutes: sumOf(focusSessions, ({ minutes }) => minutes),
    deleted: tasks.length === 0 && !review,
    estimated: sumOf(tasks, (task) => task.pomodorosEstimated),
    doneCount: sumOf(tasks, (task) => task.pomodorosDone) + ofDeleted,
  }
}

export type WeekRow = ReturnType<typeof row>

export function weekRows(tasks: Task[], focusSessions: FocusSession[], days: string[]) {
  const ofWeek = focusSessions.filter((focus) => days.includes(focusDay(focus)))
  const withFocus = new Set(ofWeek.map(({ taskId }) => taskId))
  const currentTitle = new Map(tasks.map((task) => [task.id, task.title]))
  const groups = new Map<string, WeekGroup>()
  const group = (title: string, review = false) => {
    const key = `${review}:${title}`
    const found = groups.get(key)
    if (found !== undefined) return found
    const newItem: WeekGroup = { title, review, tasks: [], focusSessions: [] }
    groups.set(key, newItem)
    return newItem
  }
  for (const task of tasks) {
    if (completedIn(task, days) || withFocus.has(task.id)) group(task.title).tasks.push(task)
  }
  for (const focus of ofWeek) {
    const review = focus.taskId === REVIEW.id
    group(currentTitle.get(focus.taskId) ?? focus.title, review).focusSessions.push(focus)
  }

  return [...groups.values()]
    .map((items) => row(items, days))
    .sort((a, b) => b.minutes - a.minutes || b.times - a.times)
}

export function formatMinutes(total: number, t: Texts) {
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  if (total === 0) return t.common.minutes(0)
  return [hours > 0 && t.focus.hours(hours), minutes > 0 && t.common.minutes(minutes)].filter(Boolean).join(' ')
}
