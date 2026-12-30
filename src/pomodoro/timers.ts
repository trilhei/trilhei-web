import {
  PAUSAS,
  avancar,
  comMinutos,
  duracaoDe,
  estadoInicial,
  iniciar,
  minutosDeFoco,
  pausar,
  pular,
  reiniciar,
} from './pomodoro'
import type { FocusMinutes, TimerPeriod, TimerState } from './pomodoro'

export type Timers = { ativa: string | null; porTarefa: Record<string, TimerState> }

export type KeptTimer = { estado: TimerState; ativa: boolean }

export type FinishedPeriod = {
  id: string
  terminado: TimerPeriod
  proximo: TimerPeriod
  fimEm: number | null
  minutos: FocusMinutes
  focoConcluido: boolean
}

export function timersVazios(): Timers {
  return { ativa: null, porTarefa: {} }
}

export function timerDe(timers: Timers, id: string, minutos?: FocusMinutes) {
  const estado = Object.hasOwn(timers.porTarefa, id) ? timers.porTarefa[id] : undefined
  if (estado === undefined) return estadoInicial(minutos)
  return minutos === undefined ? estado : comMinutos(estado, minutos)
}

export function alterarTimer(
  timers: Timers,
  id: string,
  mudar: (estado: TimerState) => TimerState,
  minutos?: FocusMinutes,
): Timers {
  return { ...timers, porTarefa: { ...timers.porTarefa, [id]: mudar(timerDe(timers, id, minutos)) } }
}

export function iniciarTimer(timers: Timers, id: string, now: number, minutos?: FocusMinutes): Timers {
  const pausados = Object.fromEntries(
    Object.entries(timers.porTarefa).map(([outra, estado]) => [outra, outra === id ? estado : pausar(estado, now)]),
  )
  const comPausados = { ...timers, porTarefa: pausados }
  return { ...alterarTimer(comPausados, id, (estado: TimerState) => iniciar(estado, now), minutos), ativa: id }
}

export function reiniciarTimer(timers: Timers, id: string) {
  return { ...alterarTimer(timers, id, reiniciar), ativa: timers.ativa === id ? null : timers.ativa }
}

export function guardarTimer(timers: Timers, id: string, now: number): KeptTimer | null {
  if (!Object.hasOwn(timers.porTarefa, id)) return null
  return { estado: pausar(timerDe(timers, id), now), ativa: timers.ativa === id }
}

export function devolverTimer(timers: Timers, id: string, guardado: KeptTimer | null): Timers {
  if (guardado === null) return timers
  return {
    ...alterarTimer(timers, id, () => guardado.estado),
    ativa: timers.ativa ?? (guardado.ativa ? id : null),
  }
}

export function pularTimer(timers: Timers, id: string, minutos?: FocusMinutes) {
  const anterior = timerDe(timers, id, minutos)
  const { estado, focoConcluido } = pular(anterior)
  const outraRodando = timers.ativa !== null && timers.ativa !== id && timerDe(timers, timers.ativa).rodando
  return {
    timers: { ...alterarTimer(timers, id, () => estado), ativa: outraRodando ? timers.ativa : id },
    focoConcluido,
    minutos: anterior.minutos,
  }
}

export function avancarTimers(timers: Timers, now: number): { timers: Timers; event: FinishedPeriod | null } {
  const { ativa } = timers
  if (ativa === null) return { timers, event: null }
  const anterior = timerDe(timers, ativa)
  const { estado, focoConcluido } = avancar(anterior, now)
  if (estado === anterior || !anterior.rodando) return { timers, event: null }
  return {
    timers: alterarTimer(timers, ativa, () => estado),
    event: {
      id: ativa,
      terminado: anterior.periodo,
      proximo: estado.periodo,
      fimEm: anterior.fimEm,
      minutos: anterior.minutos,
      focoConcluido,
    },
  }
}

export function manterApenas(timers: Timers, ids: string[]): Timers {
  const permitidos = new Set(ids)
  const entradas = Object.entries(timers.porTarefa)
  const mantidas = entradas.filter(([id]) => permitidos.has(id))
  if (mantidas.length === entradas.length) return timers
  return {
    ativa: timers.ativa !== null && permitidos.has(timers.ativa) ? timers.ativa : null,
    porTarefa: Object.fromEntries(mantidas),
  }
}

const ehObjeto = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const ehPeriodo = (value: unknown): value is TimerPeriod =>
  value === 'foco' || (typeof value === 'string' && Object.hasOwn(PAUSAS, value))

const ehFinito = (value: unknown): value is number => Number.isFinite(value)

const ehInteiro = (value: unknown): value is number => Number.isInteger(value)

function normalizarEstado(raw: unknown, now: number): TimerState | null {
  if (!ehObjeto(raw) || !ehPeriodo(raw.periodo)) return null
  if (!ehFinito(raw.restanteMs) || raw.restanteMs < 0) return null
  if (!ehInteiro(raw.focosConcluidos) || raw.focosConcluidos < 0) return null
  const rodando = raw.rodando === true
  const fimEm = rodando && ehFinito(raw.fimEm) ? raw.fimEm : null
  if (rodando && fimEm === null) return null
  const minutos = minutosDeFoco(raw.minutos)
  const duracao = duracaoDe({ periodo: raw.periodo, minutos })
  return {
    periodo: raw.periodo,
    rodando,
    fimEm: fimEm === null ? null : Math.min(fimEm, now + duracao),
    restanteMs: Math.min(raw.restanteMs, duracao),
    focosConcluidos: raw.focosConcluidos,
    minutos,
  }
}

export function normalizarTimers(raw: unknown, now: number): Timers {
  if (!ehObjeto(raw) || !ehObjeto(raw.porTarefa)) return timersVazios()
  const porTarefa = Object.fromEntries(
    Object.entries(raw.porTarefa).flatMap(([id, value]) => {
      const estado = normalizarEstado(value, now)
      return estado === null ? [] : [[id, id === raw.ativa ? estado : pausar(estado, now)] as const]
    }),
  )
  const ativa = typeof raw.ativa === 'string' && Object.hasOwn(porTarefa, raw.ativa) ? raw.ativa : null
  return { ativa, porTarefa }
}
