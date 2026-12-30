import { dayOf, msOfDay } from '../lib/dates'
import { isInToday } from './today'
import { isDueByToday } from './dueDate'
import type { Task } from './model'

export type DaySection = 'today' | 'depois'

export type Neighbors = { beforeId?: string | null; afterId?: string | null }

const DAY_MS = 24 * 60 * 60 * 1000

const tomorrow = (today: string) => dayOf(msOfDay(today) + DAY_MS)

export const sectionOfTask = (task: Task, today: string): DaySection => (isInToday(task, today) ? 'today' : 'depois')

export function inSection(task: Task, section: DaySection, today: string): Task {
  if (task.iscompleted || sectionOfTask(task, today) === section) return task
  if (section === 'today') return { ...task, todaySince: today }
  return { ...task, todaySince: null, dueDate: isDueByToday(task, today) ? tomorrow(today) : task.dueDate }
}

function place(tasks: Task[], task: Task, { beforeId, afterId }: Neighbors) {
  const others = tasks.filter(({ id }) => id !== task.id)
  const indexOf = (wanted: string | null | undefined) => others.findIndex(({ id }) => id === wanted)
  const before = indexOf(beforeId)
  const position = before === -1 ? indexOf(afterId) + 1 : before
  const noNeighbor = before === -1 && position === 0
  if (noNeighbor) return tasks.map((other) => (other.id === task.id ? task : other))
  return [...others.slice(0, position), task, ...others.slice(position)]
}

type Plan = Neighbors & { id: string; section: DaySection; today: string }

export function plan(tasks: Task[], { id, section, today, beforeId = null, afterId = null }: Plan) {
  const task = tasks.find((other) => other.id === id)
  if (task === undefined) return tasks
  const planned = inSection(task, section, today)
  if (sectionOfTask(planned, today) !== section) return tasks
  return place(tasks, planned, { beforeId, afterId })
}

type PlanBefore = Pick<Task, 'id' | 'todaySince' | 'dueDate'> & { index: number }

export function undoPlan(tasks: Task[], { id, todaySince, dueDate, index }: PlanBefore) {
  const task = tasks.find((other) => other.id === id)
  if (task === undefined || task.iscompleted) return tasks
  const others = tasks.filter((other) => other.id !== id)
  return [...others.slice(0, index), { ...task, todaySince, dueDate }, ...others.slice(index)]
}
