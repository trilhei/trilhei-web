import { focusMinutesOf } from '../pomodoro/pomodoro'
import type { FocusMinutes } from '../pomodoro/pomodoro'

export type FocusSession = { id: string; taskId: string; title: string; em: string; minutos: FocusMinutes }

const isText = (value: unknown) => typeof value === 'string' && value !== ''

type FinishedFocus = { taskId: string; title: string; instant: number; minutos: FocusMinutes }

export function createFocus({ taskId, title, instant, minutos }: FinishedFocus): FocusSession {
  return { id: `${taskId}:${instant}`, taskId, title, em: new Date(instant).toISOString(), minutos }
}

export function normalizeFocuses(raw: unknown): FocusSession[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(
      (foco) =>
        typeof foco === 'object' &&
        foco !== null &&
        isText(foco.id) &&
        isText(foco.taskId) &&
        typeof foco.title === 'string' &&
        typeof foco.em === 'string' &&
        !Number.isNaN(Date.parse(foco.em)),
    )
    .map(({ id, taskId, title, em, minutos }) => ({ id, taskId, title, em, minutos: focusMinutesOf(minutos) }))
}

export function mergeFocuses(currentItems: FocusSession[], newItems: FocusSession[]) {
  const byId = new Map(currentItems.map((foco) => [foco.id, foco]))
  for (const foco of newItems) {
    if (!byId.has(foco.id)) byId.set(foco.id, foco)
  }
  return byId.size === currentItems.length ? currentItems : [...byId.values()]
}
