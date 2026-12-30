import { yearIfDifferent, weekdayAndDate, localDay, daysBetween } from '../lib/dates'
import { isDueByToday } from './dueDate'
import type { Task } from './model'

export function completedBefore(task: Task, today: string) {
  return task.iscompleted && (!task.completedAt || localDay(Date.parse(task.completedAt)) < today)
}

export function isInToday(task: Task, today: string) {
  if (completedBefore(task, today)) return false
  return Boolean(task.todaySince) || isDueByToday(task, today)
}

export function todayProgress(ofToday: Task[]) {
  const doneItems = ofToday.filter((task) => task.iscompleted).length
  return doneItems === ofToday.length ? 'All done for today' : `${doneItems} of ${ofToday.length} done`
}

function dayLabel(day: string | null, today: string) {
  if (day === null) return 'Earlier'
  if (daysBetween(day, today) === 1) return 'Yesterday'
  return `${weekdayAndDate(day)}${yearIfDifferent(day, today)}`
}

export function completedByDay(tasks: Task[], today: string) {
  const recent = [...tasks].sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
  const groups = new Map<string | null, Task[]>()
  for (const task of recent) {
    const day = task.completedAt ? localDay(Date.parse(task.completedAt)) : null
    groups.set(day, [...(groups.get(day) ?? []), task])
  }
  return [...groups].map(([day, items]) => ({ label: dayLabel(day, today), items }))
}

export function todayBadge(task: Task, today: string) {
  if (!task.todaySince || task.iscompleted || isDueByToday(task, today)) return null
  const dias = daysBetween(task.todaySince, today)
  if (dias <= 0) return null
  return dias === 1 ? 'From yesterday' : `From ${dias} days ago`
}
