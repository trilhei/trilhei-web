import { localDay, isValidDay } from '../lib/dates'
import { proximaData } from './prazo'
import type { Task } from './model'

function criarProxima(task: Task, id: string, nowIso: string): Task | null {
  const dueDate = proximaData(task, localDay(Date.parse(nowIso)))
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

export function concluir(tasks: Task[], task: Task, nowIso: string, nextId: string): Task[] {
  const jaCriada = task.nextId !== null && tasks.some((outra) => outra.id === task.nextId)
  const proxima = task.repeat && !jaCriada ? criarProxima(task, nextId, nowIso) : null
  const feita = { ...task, iscompleted: true, completedAt: nowIso, nextId: proxima ? nextId : task.nextId }
  return tasks.flatMap((outra) => (outra.id !== task.id ? [outra] : proxima ? [feita, proxima] : [feita]))
}

function intocada(proxima: Task, task: Task) {
  if (task.nextId === null || task.completedAt === null) return false
  const original = criarProxima(task, task.nextId, task.completedAt)
  return JSON.stringify(proxima) === JSON.stringify(original)
}

export function reabrir(tasks: Task[], task: Task): Task[] {
  const proxima = tasks.find(({ id }) => id === task.nextId)
  const remover = proxima !== undefined && intocada(proxima, task)
  const reaberta = { ...task, iscompleted: false, completedAt: null, nextId: remover ? null : task.nextId }
  return tasks
    .filter((outra) => !(remover && outra === proxima))
    .map((outra) => (outra.id === task.id ? reaberta : outra))
}
