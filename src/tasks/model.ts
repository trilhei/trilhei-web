import { v4 } from 'uuid'
import { STAGES } from '../cards/schedule'
import { isValidDay } from '../lib/dates'
import { focusMinutesOf } from '../pomodoro/pomodoro'
import { isOneOf } from '../lib/isOneOf'
import { REPETITIONS, routineDay } from './dueDate'
import type { FocusMinutes } from '../pomodoro/pomodoro'
import type { ReviewInterval } from '../cards/schedule'
import type { Repetition } from './dueDate'

export const PRIORITIES = ['alta', 'media', 'baixa'] as const

export type Priority = (typeof PRIORITIES)[number]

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

export const LIMITS = {
  titulo: 200,
  description: 2000,
  subtask: 200,
  pomodorosMin: 1,
  pomodorosMax: 20,
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isNonEmptyText = (value: unknown): value is string => typeof value === 'string' && value !== ''

const isValidDate = (value: unknown): value is string => typeof value === 'string' && !Number.isNaN(Date.parse(value))

export const isRepetition = (value: unknown): value is Repetition =>
  typeof value === 'string' && Object.hasOwn(REPETITIONS, value)

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function normalizeSubtasks(subtasks: unknown): Subtask[] {
  if (!Array.isArray(subtasks)) return []
  return subtasks
    .filter(
      (sub: unknown): sub is { title: string; id?: unknown; done?: unknown } =>
        isObject(sub) && typeof sub.title === 'string',
    )
    .map((sub) => ({
      ...sub,
      id: isNonEmptyText(sub.id) ? sub.id : v4(),
      title: sub.title,
      done: Boolean(sub.done),
    }))
}

const ehInteiro = (value: unknown): value is number => Number.isInteger(value)

const isIntegerBetween = (value: unknown, min: number, max: number): value is number =>
  ehInteiro(value) && value >= min && value <= max

function normalizeDueDate(raw: Record<string, unknown>) {
  const dueDate = isValidDay(raw.dueDate) ? raw.dueDate : null
  const repeat = dueDate !== null && isRepetition(raw.repeat) ? raw.repeat : null
  const fromDueDate = routineDay(repeat, dueDate)
  return {
    dueDate,
    repeat,
    repeatDay: repeat === 'mensal' && isIntegerBetween(raw.repeatDay, 1, 31) ? raw.repeatDay : fromDueDate.repeatDay,
    repeatWeekday:
      repeat === 'semanal' && isIntegerBetween(raw.repeatWeekday, 0, 6) ? raw.repeatWeekday : fromDueDate.repeatWeekday,
  }
}

function completar(raw: Record<string, unknown>, nowIso: string): Task {
  const iscompleted = Boolean(raw.iscompleted)

  return {
    ...raw,
    id: isNonEmptyText(raw.id) ? raw.id : v4(),
    title: typeof raw.title === 'string' ? raw.title : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    iscompleted,
    createdAt: isValidDate(raw.createdAt) ? raw.createdAt : nowIso,
    completedAt: iscompleted && isValidDate(raw.completedAt) ? raw.completedAt : null,
    priority: isOneOf(PRIORITIES, raw.priority) ? raw.priority : 'media',
    subtasks: normalizeSubtasks(raw.subtasks),
    pomodorosEstimated: ehInteiro(raw.pomodorosEstimated)
      ? clamp(raw.pomodorosEstimated, LIMITS.pomodorosMin, LIMITS.pomodorosMax)
      : 1,
    pomodorosDone: ehInteiro(raw.pomodorosDone) && raw.pomodorosDone >= 0 ? raw.pomodorosDone : 0,
    focusMinutes: focusMinutesOf(raw.focusMinutes),
    todaySince: isValidDay(raw.todaySince) ? raw.todaySince : null,
    ...normalizeDueDate(raw),
    nextId: isNonEmptyText(raw.nextId) ? raw.nextId : null,
    stepId: isNonEmptyText(raw.stepId) ? raw.stepId : null,
    study: raw.study === true,
    reviewDays: isOneOf(STAGES, raw.reviewDays) ? raw.reviewDays : null,
  }
}

export const normalizeTask = (raw: unknown, nowIso: string) => (isObject(raw) ? completar(raw, nowIso) : null)

export function normalizeTasks(raw: unknown, nowIso: string) {
  if (!Array.isArray(raw)) return []
  return raw.map((item) => normalizeTask(item, nowIso)).filter((item) => item !== null)
}

export function createTask(
  title: string,
  description: string,
  nowIso: string,
  id = v4(),
  extra: Partial<Task> = {},
): Task {
  return completar({ ...extra, id, title, description, iscompleted: false, createdAt: nowIso }, nowIso)
}

export function createSubtask(title: string, id = v4()): Subtask {
  return { id, title, done: false }
}
