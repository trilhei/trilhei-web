import { v4 } from 'uuid'
import { addDays, dayOf, localDay, isValidDay, msOfDay } from '../lib/dates'
import { isOneOf } from '../lib/isOneOf'

export const PERIODS = ['week', 'month', 'year'] as const

export type GoalPeriod = (typeof PERIODS)[number]

// 0 is Sunday in `days`
export type Pace = { perDay: number; days: number[] }

export type Step = { id: string; title: string; doneDate: string | null; conceptId: string | null }

export type GoalModule = { id: string; name: string; steps: Step[] }

export type Goal = {
  id: string
  name: string
  period: GoalPeriod
  endDate: string
  pace: Pace | null
  paused: boolean
  createdAt: string
  completedAt: string | null
  lastDate: string | null
  pathId: string | null
  modules: GoalModule[]
}

// Each step is its title, or `{ title, conceptId }` when it comes from a path
export type StepDraft = string | { title: string; conceptId?: string | null }

export type ModuleDraft = { name: string; steps: StepDraft[] }

export const GOAL_LIMITS = { name: 200, title: 200, steps: 500, perDay: 3 }

export const SUGGESTED_PACE: Pace = { perDay: 1, days: [1, 2, 3, 4, 5] }

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isInteger = (value: unknown): value is number => Number.isInteger(value)
const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
const textOrNull = (value: unknown) => text(value) || null
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter(isObject) : [])
const isMoment = (value: unknown): value is string => typeof value === 'string' && !Number.isNaN(Date.parse(value))

// 0 is Sunday
export const weekdayOf = (day: string) => new Date(msOfDay(day)).getUTCDay()

export const endOfWeek = (day: string) => addDays(day, (7 - weekdayOf(day)) % 7)

export function endOfPeriod(period: GoalPeriod, next: boolean, today: string) {
  const jump = next ? 1 : 0
  if (period === 'week') return addDays(endOfWeek(today), 7 * jump)
  const year = Number(today.slice(0, 4))
  const month = Number(today.slice(5, 7))
  if (period === 'year') return `${year + jump}-12-31`
  // Day zero of a month is the last one of the previous month
  return dayOf(Date.UTC(year, month + jump, 0))
}

export function normalizePace(raw: unknown): Pace | null {
  if (!isObject(raw) || !Array.isArray(raw.days)) return null
  const { perDay, days: chosenItems } = raw
  const days = [0, 1, 2, 3, 4, 5, 6].filter((day) => chosenItems.includes(day))
  if (days.length === 0 || !isInteger(perDay) || perDay < 1 || perDay > GOAL_LIMITS.perDay) return null
  return { perDay, days }
}

type UniqueId = (id: unknown) => string

function normalizeModules(raw: unknown, uniqueId: UniqueId): GoalModule[] {
  return list(raw).map((module) => ({
    id: uniqueId(module.id),
    name: text(module.name),
    steps: list(module.steps)
      .filter((step) => text(step.title) !== '')
      .map((step) => ({
        id: uniqueId(step.id),
        title: text(step.title),
        doneDate: isValidDay(step.doneDate) ? step.doneDate : null,
        conceptId: textOrNull(step.conceptId),
      })),
  }))
}

function uniqueIdMaker(seen = new Set<string>()): UniqueId {
  return (id) => {
    const single = typeof id === 'string' && id.trim() !== '' && !seen.has(id) ? id : v4()
    seen.add(single)
    return single
  }
}

export function normalizeGoal(raw: unknown, uniqueId = uniqueIdMaker()): Goal | null {
  if (!isObject(raw) || typeof raw.id !== 'string' || text(raw.id) === '' || text(raw.name) === '') return null
  const createdAt = isMoment(raw.createdAt) ? raw.createdAt : new Date(0).toISOString()
  const period = isOneOf(PERIODS, raw.period) ? raw.period : 'month'
  return {
    id: raw.id,
    name: text(raw.name),
    period,
    endDate: isValidDay(raw.endDate) ? raw.endDate : endOfPeriod(period, false, localDay(Date.parse(createdAt))),
    pace: normalizePace(raw.pace),
    paused: raw.paused === true,
    createdAt,
    completedAt: isMoment(raw.completedAt) ? raw.completedAt : null,
    lastDate: isValidDay(raw.lastDate) ? raw.lastDate : null,
    pathId: textOrNull(raw.pathId),
    modules: normalizeModules(raw.modules, uniqueId),
  }
}

export function normalizeGoals(raw: unknown) {
  const seen = new Set<unknown>()
  const uniqueId = uniqueIdMaker()
  return list(raw)
    .filter(({ id }) => !seen.has(id) && seen.add(id))
    .map((goal) => normalizeGoal(goal, uniqueId))
    .filter((goal) => goal !== null)
}

export const createModules = (modules: ModuleDraft[], makeId: () => string = v4): GoalModule[] =>
  modules.map(({ name, steps }) => ({
    id: makeId(),
    name,
    steps: steps.map((step) => {
      const { title, conceptId = null } = typeof step === 'string' ? { title: step, conceptId: null } : step
      return { id: makeId(), title, doneDate: null, conceptId }
    }),
  }))

export type GoalDraft = {
  name: string
  period: GoalPeriod
  next: boolean
  modules: ModuleDraft[]
  pace: Pace | null
  pathId?: string | null
}

type NewGoal = GoalDraft & { today: string; now: string; makeId?: () => string }

export function createGoal({ name, period, next, modules, pace, pathId = null, today, now, makeId = v4 }: NewGoal) {
  return normalizeGoal({
    id: makeId(),
    name,
    period,
    endDate: endOfPeriod(period, next, today),
    pace,
    createdAt: now,
    pathId,
    modules: createModules(modules, makeId),
  })
}

export const stepsOf = ({ modules }: Pick<Goal, 'modules'>) => modules.flatMap(({ steps }) => steps)

export const pendingOf = (goal: Pick<Goal, 'modules'>) => stepsOf(goal).filter(({ doneDate }) => doneDate === null)

export const countDone = (steps: Step[]) => steps.filter(({ doneDate }) => doneDate !== null).length
