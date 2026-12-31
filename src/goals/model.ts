import { v4 } from 'uuid'
import { addDays, dayOf, localDay, isValidDay, msOfDay } from '../lib/dates'
import { isOneOf } from '../lib/isOneOf'

export const PERIODS = ['semana', 'mes', 'ano'] as const

export type GoalPeriod = (typeof PERIODS)[number]

// 0 is Sunday in `dias`
export type Pace = { porDia: number; dias: number[] }

export type Step = { id: string; titulo: string; feitaEm: string | null; conceitoId: string | null }

export type GoalModule = { id: string; nome: string; etapas: Step[] }

export type Goal = {
  id: string
  nome: string
  periodo: GoalPeriod
  fimDoPeriodo: string
  ritmo: Pace | null
  pausada: boolean
  criadaEm: string
  concluidaEm: string | null
  ultimoDia: string | null
  trilhaId: string | null
  modulos: GoalModule[]
}

// Each step is its title, or `{ titulo, conceitoId }` when it comes from a path
export type StepDraft = string | { titulo: string; conceitoId?: string | null }

export type ModuleDraft = { nome: string; etapas: StepDraft[] }

export const GOAL_LIMITS = { nome: 200, titulo: 200, etapas: 500, porDia: 3 }

export const SUGGESTED_PACE: Pace = { porDia: 1, dias: [1, 2, 3, 4, 5] }

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const ehInteiro = (value: unknown): value is number => Number.isInteger(value)
const texto = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
const textOrNull = (value: unknown) => texto(value) || null
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter(isObject) : [])
const isMoment = (value: unknown): value is string => typeof value === 'string' && !Number.isNaN(Date.parse(value))

// 0 is Sunday
export const weekdayOf = (day: string) => new Date(msOfDay(day)).getUTCDay()

export const endOfWeek = (day: string) => addDays(day, (7 - weekdayOf(day)) % 7)

export function fimDoPeriodo(periodo: GoalPeriod, next: boolean, today: string) {
  const jump = next ? 1 : 0
  if (periodo === 'semana') return addDays(endOfWeek(today), 7 * jump)
  const ano = Number(today.slice(0, 4))
  const mes = Number(today.slice(5, 7))
  if (periodo === 'ano') return `${ano + jump}-12-31`
  // Day zero of a month is the last one of the previous month
  return dayOf(Date.UTC(ano, mes + jump, 0))
}

export function normalizePace(raw: unknown): Pace | null {
  if (!isObject(raw) || !Array.isArray(raw.dias)) return null
  const { porDia, dias: chosenItems } = raw
  const dias = [0, 1, 2, 3, 4, 5, 6].filter((day) => chosenItems.includes(day))
  if (dias.length === 0 || !ehInteiro(porDia) || porDia < 1 || porDia > GOAL_LIMITS.porDia) return null
  return { porDia, dias }
}

type UniqueId = (id: unknown) => string

function normalizeModules(raw: unknown, uniqueId: UniqueId): GoalModule[] {
  return list(raw).map((module) => ({
    id: uniqueId(module.id),
    nome: texto(module.nome),
    etapas: list(module.etapas)
      .filter((step) => texto(step.titulo) !== '')
      .map((step) => ({
        id: uniqueId(step.id),
        titulo: texto(step.titulo),
        feitaEm: isValidDay(step.feitaEm) ? step.feitaEm : null,
        conceitoId: textOrNull(step.conceitoId),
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
  if (!isObject(raw) || typeof raw.id !== 'string' || texto(raw.id) === '' || texto(raw.nome) === '') return null
  const criadaEm = isMoment(raw.criadaEm) ? raw.criadaEm : new Date(0).toISOString()
  const periodo = isOneOf(PERIODS, raw.periodo) ? raw.periodo : 'mes'
  return {
    id: raw.id,
    nome: texto(raw.nome),
    periodo,
    fimDoPeriodo: isValidDay(raw.fimDoPeriodo)
      ? raw.fimDoPeriodo
      : fimDoPeriodo(periodo, false, localDay(Date.parse(criadaEm))),
    ritmo: normalizePace(raw.ritmo),
    pausada: raw.pausada === true,
    criadaEm,
    concluidaEm: isMoment(raw.concluidaEm) ? raw.concluidaEm : null,
    ultimoDia: isValidDay(raw.ultimoDia) ? raw.ultimoDia : null,
    trilhaId: textOrNull(raw.trilhaId),
    modulos: normalizeModules(raw.modulos, uniqueId),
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

export const createModules = (modulos: ModuleDraft[], makeId: () => string = v4): GoalModule[] =>
  modulos.map(({ nome, etapas }) => ({
    id: makeId(),
    nome,
    etapas: etapas.map((step) => {
      const { titulo, conceitoId = null } = typeof step === 'string' ? { titulo: step, conceitoId: null } : step
      return { id: makeId(), titulo, feitaEm: null, conceitoId }
    }),
  }))

export type GoalDraft = {
  nome: string
  periodo: GoalPeriod
  next: boolean
  modulos: ModuleDraft[]
  ritmo: Pace | null
  trilhaId?: string | null
}

type NewGoal = GoalDraft & { today: string; now: string; makeId?: () => string }

export function createGoal({ nome, periodo, next, modulos, ritmo, trilhaId = null, today, now, makeId = v4 }: NewGoal) {
  return normalizeGoal({
    id: makeId(),
    nome,
    periodo,
    fimDoPeriodo: fimDoPeriodo(periodo, next, today),
    ritmo,
    criadaEm: now,
    trilhaId,
    modulos: createModules(modulos, makeId),
  })
}

export const stepsOf = ({ modulos }: Pick<Goal, 'modulos'>) => modulos.flatMap(({ etapas }) => etapas)

export const pendingOf = (goal: Pick<Goal, 'modulos'>) => stepsOf(goal).filter(({ feitaEm }) => feitaEm === null)

export const countDone = (etapas: Step[]) => etapas.filter(({ feitaEm }) => feitaEm !== null).length
