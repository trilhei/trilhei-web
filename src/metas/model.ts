import { v4 } from 'uuid'
import { addDays, dayOf, localDay, isValidDay, msOfDay } from '../lib/dates'
import { isOneOf } from '../lib/isOneOf'

export const PERIODOS = ['semana', 'mes', 'ano'] as const

export type GoalPeriod = (typeof PERIODOS)[number]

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

export const LIMITES_DA_META = { nome: 200, titulo: 200, etapas: 500, porDia: 3 }

export const RITMO_SUGERIDO: Pace = { porDia: 1, dias: [1, 2, 3, 4, 5] }

const ehObjeto = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const ehInteiro = (value: unknown): value is number => Number.isInteger(value)
const texto = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
const textoOuNulo = (value: unknown) => texto(value) || null
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter(ehObjeto) : [])
const ehMomento = (value: unknown): value is string => typeof value === 'string' && !Number.isNaN(Date.parse(value))

// 0 é domingo
export const diaDaSemana = (day: string) => new Date(msOfDay(day)).getUTCDay()

export const fimDaSemana = (day: string) => addDays(day, (7 - diaDaSemana(day)) % 7)

export function fimDoPeriodo(periodo: GoalPeriod, proximo: boolean, today: string) {
  const salto = proximo ? 1 : 0
  if (periodo === 'semana') return addDays(fimDaSemana(today), 7 * salto)
  const ano = Number(today.slice(0, 4))
  const mes = Number(today.slice(5, 7))
  if (periodo === 'ano') return `${ano + salto}-12-31`
  // O dia zero de um mês é o último do mês anterior
  return dayOf(Date.UTC(ano, mes + salto, 0))
}

export function normalizarRitmo(raw: unknown): Pace | null {
  if (!ehObjeto(raw) || !Array.isArray(raw.dias)) return null
  const { porDia, dias: escolhidos } = raw
  const dias = [0, 1, 2, 3, 4, 5, 6].filter((day) => escolhidos.includes(day))
  if (dias.length === 0 || !ehInteiro(porDia) || porDia < 1 || porDia > LIMITES_DA_META.porDia) return null
  return { porDia, dias }
}

type UniqueId = (id: unknown) => string

function normalizarModulos(raw: unknown, idUnico: UniqueId): GoalModule[] {
  return list(raw).map((modulo) => ({
    id: idUnico(modulo.id),
    nome: texto(modulo.nome),
    etapas: list(modulo.etapas)
      .filter((etapa) => texto(etapa.titulo) !== '')
      .map((etapa) => ({
        id: idUnico(etapa.id),
        titulo: texto(etapa.titulo),
        feitaEm: isValidDay(etapa.feitaEm) ? etapa.feitaEm : null,
        conceitoId: textoOuNulo(etapa.conceitoId),
      })),
  }))
}

function criadorDeIdUnico(vistos = new Set<string>()): UniqueId {
  return (id) => {
    const unico = typeof id === 'string' && id.trim() !== '' && !vistos.has(id) ? id : v4()
    vistos.add(unico)
    return unico
  }
}

export function normalizarMeta(raw: unknown, idUnico = criadorDeIdUnico()): Goal | null {
  if (!ehObjeto(raw) || typeof raw.id !== 'string' || texto(raw.id) === '' || texto(raw.nome) === '') return null
  const criadaEm = ehMomento(raw.criadaEm) ? raw.criadaEm : new Date(0).toISOString()
  const periodo = isOneOf(PERIODOS, raw.periodo) ? raw.periodo : 'mes'
  return {
    id: raw.id,
    nome: texto(raw.nome),
    periodo,
    fimDoPeriodo: isValidDay(raw.fimDoPeriodo)
      ? raw.fimDoPeriodo
      : fimDoPeriodo(periodo, false, localDay(Date.parse(criadaEm))),
    ritmo: normalizarRitmo(raw.ritmo),
    pausada: raw.pausada === true,
    criadaEm,
    concluidaEm: ehMomento(raw.concluidaEm) ? raw.concluidaEm : null,
    ultimoDia: isValidDay(raw.ultimoDia) ? raw.ultimoDia : null,
    trilhaId: textoOuNulo(raw.trilhaId),
    modulos: normalizarModulos(raw.modulos, idUnico),
  }
}

export function normalizarMetas(raw: unknown) {
  const vistas = new Set<unknown>()
  const idUnico = criadorDeIdUnico()
  return list(raw)
    .filter(({ id }) => !vistas.has(id) && vistas.add(id))
    .map((meta) => normalizarMeta(meta, idUnico))
    .filter((meta) => meta !== null)
}

export const criarModulos = (modulos: ModuleDraft[], novoId: () => string = v4): GoalModule[] =>
  modulos.map(({ nome, etapas }) => ({
    id: novoId(),
    nome,
    etapas: etapas.map((etapa) => {
      const { titulo, conceitoId = null } = typeof etapa === 'string' ? { titulo: etapa, conceitoId: null } : etapa
      return { id: novoId(), titulo, feitaEm: null, conceitoId }
    }),
  }))

export type GoalDraft = {
  nome: string
  periodo: GoalPeriod
  proximo: boolean
  modulos: ModuleDraft[]
  ritmo: Pace | null
  trilhaId?: string | null
}

type NewGoal = GoalDraft & { today: string; now: string; novoId?: () => string }

export function criarMeta({
  nome,
  periodo,
  proximo,
  modulos,
  ritmo,
  trilhaId = null,
  today,
  now,
  novoId = v4,
}: NewGoal) {
  return normalizarMeta({
    id: novoId(),
    nome,
    periodo,
    fimDoPeriodo: fimDoPeriodo(periodo, proximo, today),
    ritmo,
    criadaEm: now,
    trilhaId,
    modulos: criarModulos(modulos, novoId),
  })
}

export const etapasDe = ({ modulos }: Pick<Goal, 'modulos'>) => modulos.flatMap(({ etapas }) => etapas)

export const pendentesDe = (meta: Pick<Goal, 'modulos'>) => etapasDe(meta).filter(({ feitaEm }) => feitaEm === null)

export const contarFeitas = (etapas: Step[]) => etapas.filter(({ feitaEm }) => feitaEm !== null).length
