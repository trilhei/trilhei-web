import { v4 } from 'uuid'
import { PASSOS } from '../cards/revisao'
import { isValidDay } from '../lib/dates'
import { minutosDeFoco } from '../pomodoro/pomodoro'
import { isOneOf } from '../lib/isOneOf'
import { REPETICOES, diaDaRotina } from './prazo'
import type { FocusMinutes } from '../pomodoro/pomodoro'
import type { ReviewInterval } from '../cards/revisao'
import type { Repetition } from './prazo'

export const PRIORIDADES = ['alta', 'media', 'baixa'] as const

export type Priority = (typeof PRIORIDADES)[number]

export type Subtask = { id: string; title: string; done: boolean }

// A day is a text such as 2026-12-30, and a moment is an ISO text
export type Task = {
  id: string
  title: string
  description: string
  iscompleted: boolean
  createdAt: string
  completedAt: string | null
  priority: Priority
  subtasks: Subtask[]
  pomodorosEstimated: number
  pomodorosDone: number
  focusMinutes: FocusMinutes
  todaySince: string | null
  dueDate: string | null
  repeat: Repetition | null
  repeatDay: number | null
  repeatWeekday: number | null
  nextId: string | null
  stepId: string | null
  study: boolean
  reviewDays: ReviewInterval | null
}

export const LIMITES = {
  titulo: 200,
  descricao: 2000,
  subtarefa: 200,
  pomodorosMin: 1,
  pomodorosMax: 20,
}

const ehObjeto = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const ehTextoNaoVazio = (value: unknown): value is string => typeof value === 'string' && value !== ''

const ehDataValida = (value: unknown): value is string => typeof value === 'string' && !Number.isNaN(Date.parse(value))

export const ehRepeticao = (value: unknown): value is Repetition =>
  typeof value === 'string' && Object.hasOwn(REPETICOES, value)

const limitar = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function normalizarSubtarefas(subtasks: unknown): Subtask[] {
  if (!Array.isArray(subtasks)) return []
  return subtasks
    .filter(
      (sub: unknown): sub is { title: string; id?: unknown; done?: unknown } =>
        ehObjeto(sub) && typeof sub.title === 'string',
    )
    .map((sub) => ({
      ...sub,
      id: ehTextoNaoVazio(sub.id) ? sub.id : v4(),
      title: sub.title,
      done: Boolean(sub.done),
    }))
}

const ehInteiro = (value: unknown): value is number => Number.isInteger(value)

const ehInteiroEntre = (value: unknown, min: number, max: number): value is number =>
  ehInteiro(value) && value >= min && value <= max

function normalizarPrazo(raw: Record<string, unknown>) {
  const dueDate = isValidDay(raw.dueDate) ? raw.dueDate : null
  const repeat = dueDate !== null && ehRepeticao(raw.repeat) ? raw.repeat : null
  const doPrazo = diaDaRotina(repeat, dueDate)
  return {
    dueDate,
    repeat,
    repeatDay: repeat === 'mensal' && ehInteiroEntre(raw.repeatDay, 1, 31) ? raw.repeatDay : doPrazo.repeatDay,
    repeatWeekday:
      repeat === 'semanal' && ehInteiroEntre(raw.repeatWeekday, 0, 6) ? raw.repeatWeekday : doPrazo.repeatWeekday,
  }
}

function completar(raw: Record<string, unknown>, nowIso: string): Task {
  const iscompleted = Boolean(raw.iscompleted)

  return {
    ...raw,
    id: ehTextoNaoVazio(raw.id) ? raw.id : v4(),
    title: typeof raw.title === 'string' ? raw.title : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    iscompleted,
    createdAt: ehDataValida(raw.createdAt) ? raw.createdAt : nowIso,
    completedAt: iscompleted && ehDataValida(raw.completedAt) ? raw.completedAt : null,
    priority: isOneOf(PRIORIDADES, raw.priority) ? raw.priority : 'media',
    subtasks: normalizarSubtarefas(raw.subtasks),
    pomodorosEstimated: ehInteiro(raw.pomodorosEstimated)
      ? limitar(raw.pomodorosEstimated, LIMITES.pomodorosMin, LIMITES.pomodorosMax)
      : 1,
    pomodorosDone: ehInteiro(raw.pomodorosDone) && raw.pomodorosDone >= 0 ? raw.pomodorosDone : 0,
    focusMinutes: minutosDeFoco(raw.focusMinutes),
    todaySince: isValidDay(raw.todaySince) ? raw.todaySince : null,
    ...normalizarPrazo(raw),
    nextId: ehTextoNaoVazio(raw.nextId) ? raw.nextId : null,
    stepId: ehTextoNaoVazio(raw.stepId) ? raw.stepId : null,
    study: raw.study === true,
    reviewDays: isOneOf(PASSOS, raw.reviewDays) ? raw.reviewDays : null,
  }
}

export const normalizar = (raw: unknown, nowIso: string) => (ehObjeto(raw) ? completar(raw, nowIso) : null)

export function normalizarLista(raw: unknown, nowIso: string) {
  if (!Array.isArray(raw)) return []
  return raw.map((item) => normalizar(item, nowIso)).filter((item) => item !== null)
}

export function criarTarefa(
  title: string,
  description: string,
  nowIso: string,
  id = v4(),
  extra: Partial<Task> = {},
): Task {
  return completar({ ...extra, id, title, description, iscompleted: false, createdAt: nowIso }, nowIso)
}

export function criarSubtarefa(title: string, id = v4()): Subtask {
  return { id, title, done: false }
}
