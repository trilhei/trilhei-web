import { isOneOf } from '../lib/isOneOf'
import type { Task } from '../tasks/model'

const MINUTO = 60_000

export const MINUTOS_DE_FOCO = [5, 10, 20, 25, 30] as const

export type FocusMinutes = (typeof MINUTOS_DE_FOCO)[number]

export const FOCO_PADRAO: FocusMinutes = 25

export const PAUSAS = {
  pausaCurta: 5 * MINUTO,
  pausaLonga: 15 * MINUTO,
}

export type BreakPeriod = keyof typeof PAUSAS
export type TimerPeriod = 'foco' | BreakPeriod

export type TimerState = {
  periodo: TimerPeriod
  rodando: boolean
  fimEm: number | null
  restanteMs: number
  focosConcluidos: number
  minutos: FocusMinutes
}

export const minutosDeFoco = (value: unknown): FocusMinutes => (isOneOf(MINUTOS_DE_FOCO, value) ? value : FOCO_PADRAO)

export function duracaoDe({ periodo, minutos }: Pick<TimerState, 'periodo' | 'minutos'>) {
  return periodo === 'foco' ? minutos * MINUTO : PAUSAS[periodo]
}

export const ROTULOS = {
  foco: 'Focus',
  pausaCurta: 'Short break',
  pausaLonga: 'Long break',
}

const FOCOS_POR_CICLO = 4

function entrarEm(periodo: TimerPeriod, focosConcluidos: number, minutos: FocusMinutes): TimerState {
  return {
    periodo,
    rodando: false,
    fimEm: null,
    restanteMs: duracaoDe({ periodo, minutos }),
    focosConcluidos,
    minutos,
  }
}

export function estadoInicial(minutos = FOCO_PADRAO) {
  return entrarEm('foco', 0, minutos)
}

export function naoComecou(estado: TimerState) {
  return !estado.rodando && estado.restanteMs >= duracaoDe(estado)
}

// Um foco em andamento mantém a duração com que começou. Fora dele, vale a duração da tarefa.
export function comMinutos(estado: TimerState, minutos: FocusMinutes): TimerState {
  if (estado.minutos === minutos) return estado
  if (estado.periodo !== 'foco') return { ...estado, minutos }
  return naoComecou(estado) ? entrarEm('foco', estado.focosConcluidos, minutos) : estado
}

export function restante(estado: TimerState, now: number) {
  if (!estado.rodando || estado.fimEm === null) return estado.restanteMs
  return Math.max(0, estado.fimEm - now)
}

export function iniciar(estado: TimerState, now: number): TimerState {
  if (estado.rodando) return estado
  return { ...estado, rodando: true, fimEm: now + estado.restanteMs }
}

export function pausar(estado: TimerState, now: number): TimerState {
  if (!estado.rodando) return estado
  return { ...estado, rodando: false, fimEm: null, restanteMs: restante(estado, now) }
}

export function reiniciar(estado: TimerState): TimerState {
  return { ...estado, rodando: false, fimEm: null, restanteMs: duracaoDe(estado) }
}

export function proximoPeriodo(periodo: TimerPeriod, focosConcluidos: number): TimerPeriod {
  if (periodo !== 'foco') return 'foco'
  return focosConcluidos % FOCOS_POR_CICLO === 0 ? 'pausaLonga' : 'pausaCurta'
}

export function avancar(estado: TimerState, now: number) {
  if (!estado.rodando || restante(estado, now) > 0) {
    return { estado, focoConcluido: false }
  }
  const focoConcluido = estado.periodo === 'foco'
  const focosConcluidos = estado.focosConcluidos + (focoConcluido ? 1 : 0)
  const periodo = proximoPeriodo(estado.periodo, focosConcluidos)
  return {
    estado: entrarEm(periodo, focosConcluidos, estado.minutos),
    focoConcluido,
  }
}

export function pular(estado: TimerState) {
  const focoConcluido = estado.periodo === 'foco'
  const focosConcluidos = estado.focosConcluidos + (focoConcluido ? 1 : 0)
  const periodo = proximoPeriodo(estado.periodo, focosConcluidos)
  return { estado: entrarEm(periodo, focosConcluidos, estado.minutos), focoConcluido }
}

export function voltarAoFoco(estado: TimerState) {
  if (estado.periodo === 'foco') return estado
  return entrarEm('foco', estado.focosConcluidos, estado.minutos)
}

const RETA_FINAL = MINUTO
const ATRASO_ACEITO = 30_000

// Fora: a sessão retomada com menos de 1 minuto e o aparelho que dormiu e acordou depois da hora
export function naRetaFinal(estado: TimerState, now: number) {
  if (!estado.rodando || estado.restanteMs <= RETA_FINAL) return false
  const falta = restante(estado, now)
  return falta <= RETA_FINAL && falta >= RETA_FINAL - ATRASO_ACEITO
}

export function rotuloIniciar(estado: TimerState) {
  return naoComecou(estado) ? 'Start' : 'Resume'
}

export function formatarMmSs(ms: number) {
  const totalSegundos = Math.ceil(ms / 1000)
  const minutos = String(Math.floor(totalSegundos / 60)).padStart(2, '0')
  const segundos = String(totalSegundos % 60).padStart(2, '0')
  return `${minutos}:${segundos}`
}

export function passoAtual(task: Pick<Task, 'title' | 'subtasks'>) {
  const pendente = task.subtasks.find((sub) => !sub.done)
  return pendente ? pendente.title : task.title
}
