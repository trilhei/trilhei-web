import { isOneOf } from '../lib/isOneOf'
import type { Task } from '../tasks/model'

const MINUTE = 60_000

export const FOCUS_MINUTES = [5, 10, 20, 25, 30] as const

export type FocusMinutes = (typeof FOCUS_MINUTES)[number]

export const DEFAULT_FOCUS: FocusMinutes = 25

export const BREAKS = {
  pausaCurta: 5 * MINUTE,
  pausaLonga: 15 * MINUTE,
}

export type BreakPeriod = keyof typeof BREAKS
export type TimerPeriod = 'foco' | BreakPeriod

export type TimerState = {
  periodo: TimerPeriod
  rodando: boolean
  fimEm: number | null
  restanteMs: number
  focosConcluidos: number
  minutos: FocusMinutes
}

export const focusMinutesOf = (value: unknown): FocusMinutes => (isOneOf(FOCUS_MINUTES, value) ? value : DEFAULT_FOCUS)

export function durationOf({ periodo, minutos }: Pick<TimerState, 'periodo' | 'minutos'>) {
  return periodo === 'foco' ? minutos * MINUTE : BREAKS[periodo]
}

export const LABELS = {
  foco: 'Focus',
  pausaCurta: 'Short break',
  pausaLonga: 'Long break',
}

const FOCUSES_PER_CYCLE = 4

function enter(periodo: TimerPeriod, focosConcluidos: number, minutos: FocusMinutes): TimerState {
  return {
    periodo,
    rodando: false,
    fimEm: null,
    restanteMs: durationOf({ periodo, minutos }),
    focosConcluidos,
    minutos,
  }
}

export function initialState(minutos = DEFAULT_FOCUS) {
  return enter('foco', 0, minutos)
}

export function notStarted(state: TimerState) {
  return !state.rodando && state.restanteMs >= durationOf(state)
}

// A focus in progress keeps the length it started with. Outside it, the length of the task applies
export function withMinutes(state: TimerState, minutos: FocusMinutes): TimerState {
  if (state.minutos === minutos) return state
  if (state.periodo !== 'foco') return { ...state, minutos }
  return notStarted(state) ? enter('foco', state.focosConcluidos, minutos) : state
}

export function remaining(state: TimerState, now: number) {
  if (!state.rodando || state.fimEm === null) return state.restanteMs
  return Math.max(0, state.fimEm - now)
}

export function start(state: TimerState, now: number): TimerState {
  if (state.rodando) return state
  return { ...state, rodando: true, fimEm: now + state.restanteMs }
}

export function pause(state: TimerState, now: number): TimerState {
  if (!state.rodando) return state
  return { ...state, rodando: false, fimEm: null, restanteMs: remaining(state, now) }
}

export function reset(state: TimerState): TimerState {
  return { ...state, rodando: false, fimEm: null, restanteMs: durationOf(state) }
}

export function nextPeriod(periodo: TimerPeriod, focosConcluidos: number): TimerPeriod {
  if (periodo !== 'foco') return 'foco'
  return focosConcluidos % FOCUSES_PER_CYCLE === 0 ? 'pausaLonga' : 'pausaCurta'
}

export function advance(state: TimerState, now: number) {
  if (!state.rodando || remaining(state, now) > 0) {
    return { state, focusCompleted: false }
  }
  const focusCompleted = state.periodo === 'foco'
  const focosConcluidos = state.focosConcluidos + (focusCompleted ? 1 : 0)
  const periodo = nextPeriod(state.periodo, focosConcluidos)
  return {
    state: enter(periodo, focosConcluidos, state.minutos),
    focusCompleted,
  }
}

export function skip(state: TimerState) {
  const focusCompleted = state.periodo === 'foco'
  const focosConcluidos = state.focosConcluidos + (focusCompleted ? 1 : 0)
  const periodo = nextPeriod(state.periodo, focosConcluidos)
  return { state: enter(periodo, focosConcluidos, state.minutos), focusCompleted }
}

export function backToFocus(state: TimerState) {
  if (state.periodo === 'foco') return state
  return enter('foco', state.focosConcluidos, state.minutos)
}

const LAST_STRETCH = MINUTE
const ACCEPTED_DELAY = 30_000

// Left out: a session resumed with less than 1 minute, and a device that slept and woke up after the time
export function inLastStretch(state: TimerState, now: number) {
  if (!state.rodando || state.restanteMs <= LAST_STRETCH) return false
  const missing = remaining(state, now)
  return missing <= LAST_STRETCH && missing >= LAST_STRETCH - ACCEPTED_DELAY
}

export function startLabel(state: TimerState) {
  return notStarted(state) ? 'Start' : 'Resume'
}

export function formatMmSs(ms: number) {
  const totalSeconds = Math.ceil(ms / 1000)
  const minutos = String(Math.floor(totalSeconds / 60)).padStart(2, '0')
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutos}:${seconds}`
}

export function currentStep(task: Pick<Task, 'title' | 'subtasks'>) {
  const pending = task.subtasks.find((sub) => !sub.done)
  return pending ? pending.title : task.title
}
