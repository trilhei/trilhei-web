import { localDay, isValidDay } from '../lib/dates'
import { nextDate } from './dueDate'
import type { Task } from './model'

function createNext(task: Task, id: string, nowIso: string): Task | null {
  const dueDate = nextDate(task, localDay(Date.parse(nowIso)))
  if (!isValidDay(dueDate)) return null
  return {
    ...task,
    id,
    iscompleted: false,
    createdAt: nowIso,
    completedAt: null,
    subtasks: task.subtasks.map((sub) => ({ ...sub, done: false })),
    pomodorosDone: 0,
    todaySince: null,
    dueDate,
    nextId: null,
    stepId: null,
    reviewDays: null,
  }
}

export function complete(tasks: Task[], task: Task, nowIso: string, nextId: string): Task[] {
  const alreadyCreated = task.nextId !== null && tasks.some((other) => other.id === task.nextId)
  const proxima = task.repeat && !alreadyCreated ? createNext(task, nextId, nowIso) : null
  const done = { ...task, iscompleted: true, completedAt: nowIso, nextId: proxima ? nextId : task.nextId }
  return tasks.flatMap((other) => (other.id !== task.id ? [other] : proxima ? [done, proxima] : [done]))
}

function untouched(proxima: Task, task: Task) {
  if (task.nextId === null || task.completedAt === null) return false
  const original = createNext(task, task.nextId, task.completedAt)
  return JSON.stringify(proxima) === JSON.stringify(original)
}

export function reopen(tasks: Task[], task: Task): Task[] {
  const proxima = tasks.find(({ id }) => id === task.nextId)
  const remove = proxima !== undefined && untouched(proxima, task)
  const reopened = { ...task, iscompleted: false, completedAt: null, nextId: remove ? null : task.nextId }
  return tasks
    .filter((other) => !(remove && other === proxima))
    .map((other) => (other.id === task.id ? reopened : other))
}
