import { REVIEW } from './reviewFocus'
import { dayOf, localDay, msOfDay } from '../lib/dates'
import type { Task } from '../tasks/model'
import type { FocusSession } from './focuses'

type WeekGroup = { title: string; review: boolean; tasks: Task[]; focos: FocusSession[] }

const DAY_MS = 24 * 60 * 60 * 1000

export function weekDays(day: string, offset = 0) {
  const ms = msOfDay(day)
  const sinceMonday = (new Date(ms).getUTCDay() + 6) % 7
  const monday = ms + (offset * 7 - sinceMonday) * DAY_MS
  return Array.from({ length: 7 }, (_, index) => dayOf(monday + index * DAY_MS))
}

const sumOf = <T>(items: T[], value: (item: T) => number) => items.reduce((total, item) => total + value(item), 0)

const focusDay = (foco: FocusSession) => localDay(Date.parse(foco.em))

const concluidaEm = (task: Task, dias: string[]) =>
  task.iscompleted && task.completedAt !== null && dias.includes(localDay(Date.parse(task.completedAt)))

export function minutesPerDay(focos: FocusSession[], dias: string[]) {
  return dias.map((day) =>
    sumOf(
      focos.filter((foco) => focusDay(foco) === day),
      ({ minutos }) => minutos,
    ),
  )
}

function row({ title, review, tasks, focos }: WeekGroup, dias: string[]) {
  const existing = new Set(tasks.map(({ id }) => id))
  const ofDeleted = focos.filter(({ taskId }) => !existing.has(taskId)).length
  return {
    title,
    review,
    vezes: tasks.filter((task) => concluidaEm(task, dias)).length,
    minutos: sumOf(focos, ({ minutos }) => minutos),
    deleted: tasks.length === 0 && !review,
    estimated: sumOf(tasks, (task) => task.pomodorosEstimated),
    doneCount: sumOf(tasks, (task) => task.pomodorosDone) + ofDeleted,
  }
}

export type WeekRow = ReturnType<typeof row>

export function weekRows(tasks: Task[], focos: FocusSession[], dias: string[]) {
  const ofWeek = focos.filter((foco) => dias.includes(focusDay(foco)))
  const withFocus = new Set(ofWeek.map(({ taskId }) => taskId))
  const currentTitle = new Map(tasks.map((task) => [task.id, task.title]))
  const groups = new Map<string, WeekGroup>()
  const group = (title: string, review = false) => {
    const key = `${review}:${title}`
    const existente = groups.get(key)
    if (existente !== undefined) return existente
    const newItem: WeekGroup = { title, review, tasks: [], focos: [] }
    groups.set(key, newItem)
    return newItem
  }
  for (const task of tasks) {
    if (concluidaEm(task, dias) || withFocus.has(task.id)) group(task.title).tasks.push(task)
  }
  for (const foco of ofWeek) {
    const review = foco.taskId === REVIEW.id
    group(currentTitle.get(foco.taskId) ?? foco.title, review).focos.push(foco)
  }

  return [...groups.values()]
    .map((items) => row(items, dias))
    .sort((a, b) => b.minutos - a.minutos || b.vezes - a.vezes)
}

export function formatMinutes(total: number) {
  const hours = Math.floor(total / 60)
  const minutos = total % 60
  if (total === 0) return '0 min'
  return [hours > 0 && `${hours} h`, minutos > 0 && `${minutos} min`].filter(Boolean).join(' ')
}
