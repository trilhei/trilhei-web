import { estaEmHoje } from '../tasks/hoje'
import { idDaTarefa } from './ligacao'
import { diaDaSemana, etapasDe, fimDaSemana, pendentesDe, addDays } from './model'

const NOMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DE_SEGUNDA_A_DOMINGO = [1, 2, 3, 4, 5, 6, 0]

const emAndamento = ({ ritmo, pausada, concluidaEm }) => ritmo !== null && !pausada && concluidaEm === null

const feitasNoDia = (meta, day) => etapasDe(meta).filter(({ feitaEm }) => feitaEm === day).length

function comSituacao(meta, tasks, today) {
  const porId = new Map(tasks.map((task) => [task.id, task]))
  return pendentesDe(meta).map((etapa) => {
    const task = porId.get(idDaTarefa(etapa.id))
    return { etapa, aberta: task !== undefined, emHoje: task !== undefined && estaEmHoje(task, today) }
  })
}

export function esperaODia(meta, today) {
  if (!emAndamento(meta) || !meta.ritmo.dias.includes(diaDaSemana(today))) return false
  // Também cobre o relógio que voltou: o dia já atendido não se repete
  return meta.ultimoDia === null || meta.ultimoDia < today
}

export function etapasDoDia(meta, tasks, today) {
  if (!esperaODia(meta, today)) return []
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

export const proximaEtapa = (meta, tasks, today) => comSituacao(meta, tasks, today).find(({ emHoje }) => !emHoje)?.etapa

export function prever(meta, today) {
  const plannedDays = new Map()
  if (!emAndamento(meta)) return plannedDays
  let day = today
  let vagas = meta.ritmo.porDia - feitasNoDia(meta, today)
  for (const { id } of pendentesDe(meta)) {
    while (vagas <= 0 || !meta.ritmo.dias.includes(diaDaSemana(day))) {
      day = addDays(day, 1)
      vagas = meta.ritmo.porDia
    }
    plannedDays.set(id, day)
    vagas -= 1
  }
  return plannedDays
}

export function resumoDoRitmo(meta, today) {
  const dias = [...prever(meta, today).values()]
  if (dias.length === 0) return null
  const domingo = fimDaSemana(today)
  const segunda = addDays(domingo, -6)
  const feitas = etapasDe(meta).filter(({ feitaEm }) => feitaEm !== null && feitaEm >= segunda && feitaEm <= domingo)
  return { naSemana: feitas.length + dias.filter((day) => day <= domingo).length, termino: dias.at(-1) }
}

function nomeDosDias(dias) {
  const emOrdem = DE_SEGUNDA_A_DOMINGO.filter((day) => dias.includes(day))
  if (emOrdem.length === 7) return 'every day'
  if (emOrdem.join() === '1,2,3,4,5') return 'Mon to Fri'
  return emOrdem.map((day) => NOMES[day]).join(', ')
}

export function textoDoRitmo(ritmo) {
  if (ritmo === null) return 'No daily pace'
  return `${ritmo.porDia} ${ritmo.porDia === 1 ? 'step' : 'steps'} a day, ${nomeDosDias(ritmo.dias)}`
}
