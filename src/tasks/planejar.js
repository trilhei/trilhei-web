import { dayOf, msOfDay } from '../lib/dates'
import { estaEmHoje } from './hoje'
import { venceAteHoje } from './prazo'

const DAY_MS = 24 * 60 * 60 * 1000

const amanha = (today) => dayOf(msOfDay(today) + DAY_MS)

export const secaoDaTarefa = (task, today) => (estaEmHoje(task, today) ? 'today' : 'depois')

export function naSecao(task, secao, today) {
  if (task.iscompleted || secaoDaTarefa(task, today) === secao) return task
  if (secao === 'today') return { ...task, todaySince: today }
  return { ...task, todaySince: null, dueDate: venceAteHoje(task, today) ? amanha(today) : task.dueDate }
}

function posicionar(tasks, task, { antesDe, depoisDe }) {
  const outras = tasks.filter(({ id }) => id !== task.id)
  const indiceDe = (procurado) => outras.findIndex(({ id }) => id === procurado)
  const antes = indiceDe(antesDe)
  const place = antes === -1 ? indiceDe(depoisDe) + 1 : antes
  const semVizinho = antes === -1 && place === 0
  if (semVizinho) return tasks.map((outra) => (outra.id === task.id ? task : outra))
  return [...outras.slice(0, place), task, ...outras.slice(place)]
}

export function planejar(tasks, { id, secao, today, antesDe = null, depoisDe = null }) {
  const task = tasks.find((outra) => outra.id === id)
  if (task === undefined) return tasks
  const planejada = naSecao(task, secao, today)
  if (secaoDaTarefa(planejada, today) !== secao) return tasks
  return posicionar(tasks, planejada, { antesDe, depoisDe })
}

export function desfazerPlano(tasks, { id, todaySince, dueDate, index }) {
  const task = tasks.find((outra) => outra.id === id)
  if (task === undefined || task.iscompleted) return tasks
  const outras = tasks.filter((outra) => outra.id !== id)
  return [...outras.slice(0, index), { ...task, todaySince, dueDate }, ...outras.slice(index)]
}
