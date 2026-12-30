import { estaEmHoje } from '../tasks/hoje'
import { idDaTarefa } from './ligacao'
import { addDays } from '../lib/dates'
import { diaDaSemana, etapasDe, fimDaSemana, pendentesDe } from './model'
import type { Task } from '../tasks/model'
import type { Goal, Pace } from './model'

const NOMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DE_SEGUNDA_A_DOMINGO = [1, 2, 3, 4, 5, 6, 0]

// The pace that is worth today: none for a goal that is paused or done
const ritmoAtivo = ({ ritmo, pausada, concluidaEm }: Goal) => (pausada || concluidaEm !== null ? null : ritmo)

const feitasNoDia = (meta: Goal, day: string) => etapasDe(meta).filter(({ feitaEm }) => feitaEm === day).length

function comSituacao(meta: Goal, tasks: Task[], today: string) {
  const porId = new Map(tasks.map((task) => [task.id, task]))
  return pendentesDe(meta).map((etapa) => {
    const task = porId.get(idDaTarefa(etapa.id))
    return { etapa, aberta: task !== undefined, emHoje: task !== undefined && estaEmHoje(task, today) }
  })
}

export function esperaODia(meta: Goal, today: string) {
  if (!ritmoAtivo(meta)?.dias.includes(diaDaSemana(today))) return false
  // Também cobre o relógio que voltou: o dia já atendido não se repete
  return meta.ultimoDia === null || meta.ultimoDia < today
}

export function etapasDoDia(meta: Goal, tasks: Task[], today: string) {
  if (meta.ritmo === null || !esperaODia(meta, today)) return []
  const vagas = Math.max(0, meta.ritmo.porDia - feitasNoDia(meta, today))
  const pendentes = comSituacao(meta, tasks, today)
  return [
    ...pendentes.filter(({ emHoje }) => emHoje),
    ...pendentes.filter(({ aberta, emHoje }) => aberta && !emHoje),
    ...pendentes.filter(({ aberta }) => !aberta),
  ]
    .slice(0, vagas)
    .map(({ etapa }) => etapa)
}

export const proximaEtapa = (meta: Goal, tasks: Task[], today: string) =>
  comSituacao(meta, tasks, today).find(({ emHoje }) => !emHoje)?.etapa

export function prever(meta: Goal, today: string) {
  const plannedDays = new Map<string, string>()
  const ritmo = ritmoAtivo(meta)
  if (ritmo === null) return plannedDays
  let day = today
  let vagas = ritmo.porDia - feitasNoDia(meta, today)
  for (const { id } of pendentesDe(meta)) {
    while (vagas <= 0 || !ritmo.dias.includes(diaDaSemana(day))) {
      day = addDays(day, 1)
      vagas = ritmo.porDia
    }
    plannedDays.set(id, day)
    vagas -= 1
  }
  return plannedDays
}

export function resumoDoRitmo(meta: Goal, today: string) {
  const dias = [...prever(meta, today).values()]
  if (dias.length === 0) return null
  const domingo = fimDaSemana(today)
  const segunda = addDays(domingo, -6)
  const feitas = etapasDe(meta).filter(({ feitaEm }) => feitaEm !== null && feitaEm >= segunda && feitaEm <= domingo)
  return { naSemana: feitas.length + dias.filter((day) => day <= domingo).length, termino: dias.at(-1) }
}

function nomeDosDias(dias: number[]) {
  const emOrdem = DE_SEGUNDA_A_DOMINGO.filter((day) => dias.includes(day))
  if (emOrdem.length === 7) return 'every day'
  if (emOrdem.join() === '1,2,3,4,5') return 'Mon to Fri'
  return emOrdem.map((day) => NOMES[day]).join(', ')
}

export function textoDoRitmo(ritmo: Pace | null) {
  if (ritmo === null) return 'No daily pace'
  return `${ritmo.porDia} ${ritmo.porDia === 1 ? 'step' : 'steps'} a day, ${nomeDosDias(ritmo.dias)}`
}
