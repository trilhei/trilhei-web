import { focusMinutesOf } from '../pomodoro/pomodoro'
import type { FocusMinutes } from '../pomodoro/pomodoro'

export type FocusSession = { id: string; taskId: string; title: string; at: string; minutes: FocusMinutes }

const isText = (value: unknown) => typeof value === 'string' && value !== ''

type FinishedFocus = { taskId: string; title: string; instant: number; minutes: FocusMinutes }

export function createFocus({ taskId, title, instant, minutes }: FinishedFocus): FocusSession {
  return { id: `${taskId}:${instant}`, taskId, title, at: new Date(instant).toISOString(), minutes }
}

export function normalizeFocuses(raw: unknown): FocusSession[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(
      (focus) =>
        typeof focus === 'object' &&
        focus !== null &&
        isText(focus.id) &&
        isText(focus.taskId) &&
        typeof focus.title === 'string' &&
        typeof focus.at === 'string' &&
        !Number.isNaN(Date.parse(focus.at)),
    )
    .map(({ id, taskId, title, at, minutes }) => ({ id, taskId, title, at, minutes: focusMinutesOf(minutes) }))
}

export function mergeFocuses(currentItems: FocusSession[], newItems: FocusSession[]) {
  const byId = new Map(currentItems.map((focus) => [focus.id, focus]))
  for (const focus of newItems) {
    if (!byId.has(focus.id)) byId.set(focus.id, focus)
  }
  return byId.size === currentItems.length ? currentItems : [...byId.values()]
}
