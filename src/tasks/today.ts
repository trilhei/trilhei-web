import { capitalized, yearIfDifferent, weekdayAndDate, localDay, daysBetween } from '../lib/dates'
import { isDueByToday } from './dueDate'
import type { Texts } from '../language/en'
import type { Task } from './model'

export function completedBefore(task: Task, today: string) {
  return task.completed && (!task.completedAt || localDay(Date.parse(task.completedAt)) < today)
}

export function isInToday(task: Task, today: string) {
  if (completedBefore(task, today)) return false
  return Boolean(task.todaySince) || isDueByToday(task, today)
}

export function todayProgress(ofToday: Task[], t: Texts) {
  return t.tasks.progress(ofToday.filter((task) => task.completed).length, ofToday.length)
}

function dayLabel(day: string | null, today: string, t: Texts, locale: string) {
  if (day === null) return t.tasks.earlier
  if (daysBetween(day, today) === 1) return t.tasks.yesterday
  return capitalized(`${weekdayAndDate(day, locale)}${yearIfDifferent(day, today, locale)}`)
}

export function completedByDay(tasks: Task[], today: string, t: Texts, locale: string) {
  const recent = [...tasks].sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
  const groups = new Map<string | null, Task[]>()
  for (const task of recent) {
    const day = task.completedAt ? localDay(Date.parse(task.completedAt)) : null
    groups.set(day, [...(groups.get(day) ?? []), task])
  }
  return [...groups].map(([day, items]) => ({ label: dayLabel(day, today, t, locale), items }))
}

export function todayBadge(task: Task, today: string, t: Texts) {
  if (!task.todaySince || task.completed || isDueByToday(task, today)) return null
  const days = daysBetween(task.todaySince, today)
  return days <= 0 ? null : t.tasks.fromDaysAgo(days)
}
