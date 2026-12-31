import { isOneOf } from '../lib/isOneOf'
import type { Task } from '../tasks/model'

const MINUTE = 60_000

export const FOCUS_MINUTES = [5, 10, 20, 25, 30] as const

export type FocusMinutes = (typeof FOCUS_MINUTES)[number]

export const DEFAULT_FOCUS: FocusMinutes = 25

export const BREAKS = {
  shortBreak: 5 * MINUTE,
  longBreak: 15 * MINUTE,
}

export type BreakPeriod = keyof typeof BREAKS
export type TimerPeriod = 'focus' | BreakPeriod

export type TimerState = {
  period: TimerPeriod
  running: boolean
  endsAt: number | null
  remainingMs: number
  completedFocuses: number
  minutes: FocusMinutes
}

export const focusMinutesOf = (value: unknown): FocusMinutes => (isOneOf(FOCUS_MINUTES, value) ? value : DEFAULT_FOCUS)

export function durationOf({ period, minutes }: Pick<TimerState, 'period' | 'minutes'>) {
  return period === 'focus' ? minutes * MINUTE : BREAKS[period]
}

export const LABELS = {
  focus: 'Focus',
  shortBreak: 'Short break',
  longBreak: 'Long break',
}

const FOCUSES_PER_CYCLE = 4

function enter(period: TimerPeriod, completedFocuses: number, minutes: FocusMinutes): TimerState {
  return {
    period,
    running: false,
    endsAt: null,
    remainingMs: durationOf({ period, minutes }),
    completedFocuses,
    minutes,
  }
}

export function initialState(minutes = DEFAULT_FOCUS) {
  return enter('focus', 0, minutes)
}

export function notStarted(state: TimerState) {
  return !state.running && state.remainingMs >= durationOf(state)
}

// A focus in progress keeps the length it started with. Outside it, the length of the task applies
export function withMinutes(state: TimerState, minutes: FocusMinutes): TimerState {
  if (state.minutes === minutes) return state
  if (state.period !== 'focus') return { ...state, minutes }
  return notStarted(state) ? enter('focus', state.completedFocuses, minutes) : state
}

export function remaining(state: TimerState, now: number) {
  if (!state.running || state.endsAt === null) return state.remainingMs
  return Math.max(0, state.endsAt - now)
}

export function start(state: TimerState, now: number): TimerState {
  if (state.running) return state
  return { ...state, running: true, endsAt: now + state.remainingMs }
}

export function pause(state: TimerState, now: number): TimerState {
  if (!state.running) return state
  return { ...state, running: false, endsAt: null, remainingMs: remaining(state, now) }
}

export function reset(state: TimerState): TimerState {
  return { ...state, running: false, endsAt: null, remainingMs: durationOf(state) }
}

export function nextPeriod(period: TimerPeriod, completedFocuses: number): TimerPeriod {
  if (period !== 'focus') return 'focus'
  return completedFocuses % FOCUSES_PER_CYCLE === 0 ? 'longBreak' : 'shortBreak'
}

export function advance(state: TimerState, now: number) {
  if (!state.running || remaining(state, now) > 0) {
    return { state, focusCompleted: false }
  }
  const focusCompleted = state.period === 'focus'
  const completedFocuses = state.completedFocuses + (focusCompleted ? 1 : 0)
  const period = nextPeriod(state.period, completedFocuses)
  return {
    state: enter(period, completedFocuses, state.minutes),
    focusCompleted,
  }
}

export function skip(state: TimerState) {
  const focusCompleted = state.period === 'focus'
  const completedFocuses = state.completedFocuses + (focusCompleted ? 1 : 0)
  const period = nextPeriod(state.period, completedFocuses)
  return { state: enter(period, completedFocuses, state.minutes), focusCompleted }
}

export function backToFocus(state: TimerState) {
  if (state.period === 'focus') return state
  return enter('focus', state.completedFocuses, state.minutes)
}

const LAST_STRETCH = MINUTE
const ACCEPTED_DELAY = 30_000

// Left out: a session resumed with less than 1 minute, and a device that slept and woke up after the time
export function inLastStretch(state: TimerState, now: number) {
  if (!state.running || state.remainingMs <= LAST_STRETCH) return false
  const missing = remaining(state, now)
  return missing <= LAST_STRETCH && missing >= LAST_STRETCH - ACCEPTED_DELAY
}

export function startLabel(state: TimerState) {
  return notStarted(state) ? 'Start' : 'Resume'
}

export function formatMmSs(ms: number) {
  const totalSeconds = Math.ceil(ms / 1000)
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0')
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

export function currentStep(task: Pick<Task, 'title' | 'subtasks'>) {
  const pending = task.subtasks.find((sub) => !sub.done)
  return pending ? pending.title : task.title
}
