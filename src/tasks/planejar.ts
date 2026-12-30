import { dayOf, msOfDay } from '../lib/dates'
import { estaEmHoje } from './hoje'
import { venceAteHoje } from './prazo'
import type { Task } from './model'

export type DaySection = 'today' | 'depois'

export type Neighbors = { antesDe?: string | null; depoisDe?: string | null }

const DAY_MS = 24 * 60 * 60 * 1000

const amanha = (today: string) => dayOf(msOfDay(today) + DAY_MS)

export const secaoDaTarefa = (task: Task, today: string): DaySection => (estaEmHoje(task, today) ? 'today' : 'depois')

export function naSecao(task: Task, secao: DaySection, today: string): Task {
  if (task.iscompleted || secaoDaTarefa(task, today) === secao) return task
  if (secao === 'today') return { ...task, todaySince: today }
  return { ...task, todaySince: null, dueDate: venceAteHoje(task, today) ? amanha(today) : task.dueDate }
}

function posicionar(tasks: Task[], task: Task, { antesDe, depoisDe }: Neighbors) {
  const outras = tasks.filter(({ id }) => id !== task.id)
  const indiceDe = (procurado: string | null | undefined) => outras.findIndex(({ id }) => id === procurado)
  const antes = indiceDe(antesDe)
  const place = antes === -1 ? indiceDe(depoisDe) + 1 : antes
  const semVizinho = antes === -1 && place === 0
  if (semVizinho) return tasks.map((outra) => (outra.id === task.id ? task : outra))
  return [...outras.slice(0, place), task, ...outras.slice(place)]
}

type Plan = Neighbors & { id: string; secao: DaySection; today: string }

export function planejar(tasks: Task[], { id, secao, today, antesDe = null, depoisDe = null }: Plan) {
  const task = tasks.find((outra) => outra.id === id)
  if (task === undefined) return tasks
  const planejada = naSecao(task, secao, today)
  if (secaoDaTarefa(planejada, today) !== secao) return tasks
  return posicionar(tasks, planejada, { antesDe, depoisDe })
}

type PlanBefore = Pick<Task, 'id' | 'todaySince' | 'dueDate'> & { index: number }

export function desfazerPlano(tasks: Task[], { id, todaySince, dueDate, index }: PlanBefore) {
  const task = tasks.find((outra) => outra.id === id)
  if (task === undefined || task.iscompleted) return tasks
  const outras = tasks.filter((outra) => outra.id !== id)
  return [...outras.slice(0, index), { ...task, todaySince, dueDate }, ...outras.slice(index)]
}
