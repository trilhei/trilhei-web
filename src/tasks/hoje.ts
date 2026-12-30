import { yearIfDifferent, weekdayAndDate, localDay, daysBetween } from '../lib/dates'
import { venceAteHoje } from './prazo'
import type { Task } from './model'

export function concluidaAntesDe(task: Task, today: string) {
  return task.iscompleted && (!task.completedAt || localDay(Date.parse(task.completedAt)) < today)
}

export function estaEmHoje(task: Task, today: string) {
  if (concluidaAntesDe(task, today)) return false
  return Boolean(task.todaySince) || venceAteHoje(task, today)
}

export function progressoDeHoje(deHoje: Task[]) {
  const feitas = deHoje.filter((task) => task.iscompleted).length
  return feitas === deHoje.length ? 'All done for today' : `${feitas} of ${deHoje.length} done`
}

function rotuloDoDia(day: string | null, today: string) {
  if (day === null) return 'Earlier'
  if (daysBetween(day, today) === 1) return 'Yesterday'
  return `${weekdayAndDate(day)}${yearIfDifferent(day, today)}`
}

export function concluidasPorDia(tasks: Task[], today: string) {
  const recentes = [...tasks].sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
  const grupos = new Map<string | null, Task[]>()
  for (const task of recentes) {
    const day = task.completedAt ? localDay(Date.parse(task.completedAt)) : null
    grupos.set(day, [...(grupos.get(day) ?? []), task])
  }
  return [...grupos].map(([day, itens]) => ({ rotulo: rotuloDoDia(day, today), itens }))
}

export function seloDeHoje(task: Task, today: string) {
  if (!task.todaySince || task.iscompleted || venceAteHoje(task, today)) return null
  const dias = daysBetween(task.todaySince, today)
  if (dias <= 0) return null
  return dias === 1 ? 'From yesterday' : `From ${dias} days ago`
}
