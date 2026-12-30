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

export type Timers = { ativa: string | null; porTarefa: Record<string, TimerState> }

export type KeptTimer = { state: TimerState; ativa: boolean }

export type FinishedPeriod = {
  id: string
  ended: TimerPeriod
  next: TimerPeriod
  fimEm: number
  minutos: FocusMinutes
  focusCompleted: boolean
}

export function emptyTimers(): Timers {
  return { ativa: null, porTarefa: {} }
}

export function timerOf(timers: Timers, id: string, minutos?: FocusMinutes) {
  const state = Object.hasOwn(timers.porTarefa, id) ? timers.porTarefa[id] : undefined
  if (state === undefined) return initialState(minutos)
  return minutos === undefined ? state : withMinutes(state, minutos)
}

export function changeTimer(
  timers: Timers,
  id: string,
  change: (state: TimerState) => TimerState,
  minutos?: FocusMinutes,
): Timers {
  return { ...timers, porTarefa: { ...timers.porTarefa, [id]: change(timerOf(timers, id, minutos)) } }
}

export function startTimer(timers: Timers, id: string, now: number, minutos?: FocusMinutes): Timers {
  const paused = Object.fromEntries(
    Object.entries(timers.porTarefa).map(([other, state]) => [other, other === id ? state : pause(state, now)]),
  )
  const withPaused = { ...timers, porTarefa: paused }
  return { ...changeTimer(withPaused, id, (state: TimerState) => start(state, now), minutos), ativa: id }
}

export function resetTimer(timers: Timers, id: string) {
  return { ...changeTimer(timers, id, reset), ativa: timers.ativa === id ? null : timers.ativa }
}

export function keepTimer(timers: Timers, id: string, now: number): KeptTimer | null {
  if (!Object.hasOwn(timers.porTarefa, id)) return null
  return { state: pause(timerOf(timers, id), now), ativa: timers.ativa === id }
}

export function restoreTimer(timers: Timers, id: string, kept: KeptTimer | null): Timers {
  if (kept === null) return timers
  return {
    ...changeTimer(timers, id, () => kept.state),
    ativa: timers.ativa ?? (kept.ativa ? id : null),
  }
}

export function skipTimer(timers: Timers, id: string, minutos?: FocusMinutes) {
  const previous = timerOf(timers, id, minutos)
  const { state, focusCompleted } = skip(previous)
  const otherRunning = timers.ativa !== null && timers.ativa !== id && timerOf(timers, timers.ativa).rodando
  return {
    timers: { ...changeTimer(timers, id, () => state), ativa: otherRunning ? timers.ativa : id },
    focusCompleted,
    minutos: previous.minutos,
  }
}

export function advanceTimers(timers: Timers, now: number): { timers: Timers; event: FinishedPeriod | null } {
  const { ativa } = timers
  if (ativa === null) return { timers, event: null }
  const previous = timerOf(timers, ativa)
  const { state, focusCompleted } = advance(previous, now)
  if (state === previous || !previous.rodando || previous.fimEm === null) return { timers, event: null }
  return {
    timers: changeTimer(timers, ativa, () => state),
    event: {
      id: ativa,
      ended: previous.periodo,
      next: state.periodo,
      fimEm: previous.fimEm,
      minutos: previous.minutos,
      focusCompleted,
    },
  }
}

export function keepOnly(timers: Timers, ids: string[]): Timers {
  const allowed = new Set(ids)
  const entries = Object.entries(timers.porTarefa)
  const keptEntries = entries.filter(([id]) => allowed.has(id))
  if (keptEntries.length === entries.length) return timers
  return {
    ativa: timers.ativa !== null && allowed.has(timers.ativa) ? timers.ativa : null,
    porTarefa: Object.fromEntries(keptEntries),
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const ehPeriodo = (value: unknown): value is TimerPeriod =>
  value === 'foco' || (typeof value === 'string' && Object.hasOwn(BREAKS, value))

const ehFinito = (value: unknown): value is number => Number.isFinite(value)

const ehInteiro = (value: unknown): value is number => Number.isInteger(value)

function normalizeState(raw: unknown, now: number): TimerState | null {
  if (!isObject(raw) || !ehPeriodo(raw.periodo)) return null
  if (!ehFinito(raw.restanteMs) || raw.restanteMs < 0) return null
  if (!ehInteiro(raw.focosConcluidos) || raw.focosConcluidos < 0) return null
  const rodando = raw.rodando === true
  const fimEm = rodando && ehFinito(raw.fimEm) ? raw.fimEm : null
  if (rodando && fimEm === null) return null
  const minutos = focusMinutesOf(raw.minutos)
  const duration = durationOf({ periodo: raw.periodo, minutos })
  return {
    periodo: raw.periodo,
    rodando,
    fimEm: fimEm === null ? null : Math.min(fimEm, now + duration),
    restanteMs: Math.min(raw.restanteMs, duration),
    focosConcluidos: raw.focosConcluidos,
    minutos,
  }
}

export function normalizeTimers(raw: unknown, now: number): Timers {
  if (!isObject(raw) || !isObject(raw.porTarefa)) return emptyTimers()
  const porTarefa = Object.fromEntries(
    Object.entries(raw.porTarefa).flatMap(([id, value]) => {
      const state = normalizeState(value, now)
      return state === null ? [] : [[id, id === raw.ativa ? state : pause(state, now)] as const]
    }),
  )
  const ativa = typeof raw.ativa === 'string' && Object.hasOwn(porTarefa, raw.ativa) ? raw.ativa : null
  return { ativa, porTarefa }
}
