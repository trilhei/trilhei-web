import {
  BREAKS,
  advance,
  withMinutes,
  durationOf,
  initialState,
  start,
  focusMinutesOf,
  pause,
  skip,
  reset,
} from './pomodoro'
import type { FocusMinutes, TimerPeriod, TimerState } from './pomodoro'

export type Timers = { active: string | null; byTask: Record<string, TimerState> }

export type KeptTimer = { state: TimerState; active: boolean }

export type FinishedPeriod = {
  id: string
  ended: TimerPeriod
  next: TimerPeriod
  endsAt: number
  minutes: FocusMinutes
  focusCompleted: boolean
}

export function emptyTimers(): Timers {
  return { active: null, byTask: {} }
}

export function timerOf(timers: Timers, id: string, minutes?: FocusMinutes) {
  const state = Object.hasOwn(timers.byTask, id) ? timers.byTask[id] : undefined
  if (state === undefined) return initialState(minutes)
  return minutes === undefined ? state : withMinutes(state, minutes)
}

export function changeTimer(
  timers: Timers,
  id: string,
  change: (state: TimerState) => TimerState,
  minutes?: FocusMinutes,
): Timers {
  return { ...timers, byTask: { ...timers.byTask, [id]: change(timerOf(timers, id, minutes)) } }
}

export function startTimer(timers: Timers, id: string, now: number, minutes?: FocusMinutes): Timers {
  const paused = Object.fromEntries(
    Object.entries(timers.byTask).map(([other, state]) => [other, other === id ? state : pause(state, now)]),
  )
  const withPaused = { ...timers, byTask: paused }
  return { ...changeTimer(withPaused, id, (state: TimerState) => start(state, now), minutes), active: id }
}

export function resetTimer(timers: Timers, id: string) {
  return { ...changeTimer(timers, id, reset), active: timers.active === id ? null : timers.active }
}

export function keepTimer(timers: Timers, id: string, now: number): KeptTimer | null {
  if (!Object.hasOwn(timers.byTask, id)) return null
  return { state: pause(timerOf(timers, id), now), active: timers.active === id }
}

export function restoreTimer(timers: Timers, id: string, kept: KeptTimer | null): Timers {
  if (kept === null) return timers
  return {
    ...changeTimer(timers, id, () => kept.state),
    active: timers.active ?? (kept.active ? id : null),
  }
}

export function skipTimer(timers: Timers, id: string, minutes?: FocusMinutes) {
  const previous = timerOf(timers, id, minutes)
  const { state, focusCompleted } = skip(previous)
  const otherRunning = timers.active !== null && timers.active !== id && timerOf(timers, timers.active).running
  return {
    timers: { ...changeTimer(timers, id, () => state), active: otherRunning ? timers.active : id },
    focusCompleted,
    minutes: previous.minutes,
  }
}

export function advanceTimers(timers: Timers, now: number): { timers: Timers; event: FinishedPeriod | null } {
  const { active } = timers
  if (active === null) return { timers, event: null }
  const previous = timerOf(timers, active)
  const { state, focusCompleted } = advance(previous, now)
  if (state === previous || !previous.running || previous.endsAt === null) return { timers, event: null }
  return {
    timers: changeTimer(timers, active, () => state),
    event: {
      id: active,
      ended: previous.period,
      next: state.period,
      endsAt: previous.endsAt,
      minutes: previous.minutes,
      focusCompleted,
    },
  }
}

export function keepOnly(timers: Timers, ids: string[]): Timers {
  const allowed = new Set(ids)
  const entries = Object.entries(timers.byTask)
  const keptEntries = entries.filter(([id]) => allowed.has(id))
  if (keptEntries.length === entries.length) return timers
  return {
    active: timers.active !== null && allowed.has(timers.active) ? timers.active : null,
    byTask: Object.fromEntries(keptEntries),
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isPeriod = (value: unknown): value is TimerPeriod =>
  value === 'focus' || (typeof value === 'string' && Object.hasOwn(BREAKS, value))

const isFiniteNumber = (value: unknown): value is number => Number.isFinite(value)

const isInteger = (value: unknown): value is number => Number.isInteger(value)

function normalizeState(raw: unknown, now: number): TimerState | null {
  if (!isObject(raw) || !isPeriod(raw.period)) return null
  if (!isFiniteNumber(raw.remainingMs) || raw.remainingMs < 0) return null
  if (!isInteger(raw.completedFocuses) || raw.completedFocuses < 0) return null
  const running = raw.running === true
  const endsAt = running && isFiniteNumber(raw.endsAt) ? raw.endsAt : null
  if (running && endsAt === null) return null
  const minutes = focusMinutesOf(raw.minutes)
  const duration = durationOf({ period: raw.period, minutes })
  return {
    period: raw.period,
    running,
    endsAt: endsAt === null ? null : Math.min(endsAt, now + duration),
    remainingMs: Math.min(raw.remainingMs, duration),
    completedFocuses: raw.completedFocuses,
    minutes,
  }
}

export function normalizeTimers(raw: unknown, now: number): Timers {
  if (!isObject(raw) || !isObject(raw.byTask)) return emptyTimers()
  const byTask = Object.fromEntries(
    Object.entries(raw.byTask).flatMap(([id, value]) => {
      const state = normalizeState(value, now)
      return state === null ? [] : [[id, id === raw.active ? state : pause(state, now)] as const]
    }),
  )
  const active = typeof raw.active === 'string' && Object.hasOwn(byTask, raw.active) ? raw.active : null
  return { active, byTask }
}
