import { arrayMove } from '../lib/arrayMove'
import { acompanharTarefas } from './ligacao'
import { fimDoPeriodo, normalizarRitmo, pendentesDe } from './model'
import type { ImportMode } from '../tasks/tasksReducer'
import type { Task } from '../tasks/model'
import type { Goal, GoalModule, GoalPeriod, Pace, Step } from './model'

export type PeriodChoice = { periodo: GoalPeriod; proximo: boolean }

export type GoalsAction =
  | { type: 'criar'; meta: Goal }
  | { type: 'renomear'; id: string; nome: string }
  | ({ type: 'trocarPeriodo'; id: string; today: string } & PeriodChoice)
  | { type: 'trocarRitmo'; id: string; ritmo: Pace | null }
  | { type: 'pausar'; id: string; pausada: boolean }
  | { type: 'concluir'; id: string; now: string }
  | { type: 'reabrir'; id: string }
  | { type: 'excluir'; id: string }
  | { type: 'devolver'; meta: Goal; index: number }
  | { type: 'acrescentar'; id: string; modulos: GoalModule[] }
  | { type: 'trocarModulos'; id: string; modulos: GoalModule[] }
  | { type: 'renomearModulo'; id: string; moduloId: string; nome: string }
  | { type: 'moverModulo'; id: string; from: number; to: number }
  | { type: 'removerModulo'; id: string; moduloId: string }
  | { type: 'renomearEtapa'; id: string; etapaId: string; titulo: string }
  | { type: 'marcarEtapa'; id: string; etapaId: string; day: string | null }
  | { type: 'moverEtapa'; id: string; moduloId: string; from: number; to: number }
  | { type: 'removerEtapa'; id: string; etapaId: string }
  | { type: 'marcarDia'; ids: string[]; today: string }
  | { type: 'acompanhar'; tasks: Task[] }
  | { type: 'importar'; metas: Goal[]; modo: ImportMode }
  | { type: 'sync'; metas: Goal[] }

const atualizar = (metas: Goal[], id: string, mudar: (meta: Goal) => Goal) =>
  metas.map((meta) => (meta.id === id ? mudar(meta) : meta))

const nosModulos = (metas: Goal[], id: string, mudar: (modulos: GoalModule[]) => GoalModule[]) =>
  atualizar(metas, id, (meta) => ({ ...meta, modulos: mudar(meta.modulos) }))

const nasEtapas = (metas: Goal[], id: string, mudar: (etapas: Step[]) => Step[]) =>
  nosModulos(metas, id, (modulos) => modulos.map((modulo) => ({ ...modulo, etapas: mudar(modulo.etapas) })))

const naEtapa = (metas: Goal[], { id, etapaId }: { id: string; etapaId: string }, parte: Partial<Step>) =>
  nasEtapas(metas, id, (etapas) => etapas.map((etapa) => (etapa.id === etapaId ? { ...etapa, ...parte } : etapa)))

function juntarModulos(atuais: GoalModule[], novos: GoalModule[]) {
  const [primeiro, ...resto] = novos
  const ultimo = atuais.at(-1)
  if (ultimo === undefined || primeiro === undefined || primeiro.nome !== '') return [...atuais, ...novos]
  return [...atuais.slice(0, -1), { ...ultimo, etapas: [...ultimo.etapas, ...primeiro.etapas] }, ...resto]
}

export function metasReducer(metas: Goal[], acao: GoalsAction): Goal[] {
  switch (acao.type) {
    case 'criar':
      return [...metas, acao.meta]

    case 'renomear': {
      const nome = acao.nome.trim()
      return nome === '' ? metas : atualizar(metas, acao.id, (meta) => ({ ...meta, nome }))
    }

    case 'trocarPeriodo':
      return atualizar(metas, acao.id, (meta) => ({
        ...meta,
        periodo: acao.periodo,
        fimDoPeriodo: fimDoPeriodo(acao.periodo, acao.proximo, acao.today),
      }))

    case 'trocarRitmo':
      return atualizar(metas, acao.id, (meta) => ({ ...meta, ritmo: normalizarRitmo(acao.ritmo), ultimoDia: null }))

    case 'pausar':
      return atualizar(metas, acao.id, (meta) => ({ ...meta, pausada: acao.pausada }))

    case 'concluir':
      return atualizar(metas, acao.id, (meta) => ({ ...meta, concluidaEm: acao.now }))

    case 'reabrir':
      return atualizar(metas, acao.id, (meta) => ({ ...meta, concluidaEm: null }))

    case 'excluir':
      return metas.filter((meta) => meta.id !== acao.id)

    case 'devolver':
      if (metas.some((meta) => meta.id === acao.meta.id)) return metas
      return [...metas.slice(0, acao.index), acao.meta, ...metas.slice(acao.index)]

    case 'acrescentar':
      return atualizar(metas, acao.id, (meta) => ({
        ...meta,
        modulos: juntarModulos(meta.modulos, acao.modulos),
        // Com etapa pendente, zerar traria de volta a que a pessoa levou para Later hoje
        ultimoDia: pendentesDe(meta).length === 0 ? null : meta.ultimoDia,
      }))

    case 'trocarModulos':
      return nosModulos(metas, acao.id, () => acao.modulos)

    case 'renomearModulo':
      return nosModulos(metas, acao.id, (modulos) =>
        modulos.map((modulo) => (modulo.id === acao.moduloId ? { ...modulo, nome: acao.nome.trim() } : modulo)),
      )

    case 'moverModulo':
      return nosModulos(metas, acao.id, (modulos) => arrayMove(modulos, acao.from, acao.to))

    case 'removerModulo':
      return nosModulos(metas, acao.id, (modulos) => modulos.filter((modulo) => modulo.id !== acao.moduloId))

    case 'renomearEtapa': {
      const titulo = acao.titulo.trim()
      return titulo === '' ? metas : naEtapa(metas, acao, { titulo })
    }

    case 'marcarEtapa':
      return naEtapa(metas, acao, { feitaEm: acao.day })

    case 'moverEtapa':
      return nosModulos(metas, acao.id, (modulos) =>
        modulos.map((modulo) =>
          modulo.id === acao.moduloId ? { ...modulo, etapas: arrayMove(modulo.etapas, acao.from, acao.to) } : modulo,
        ),
      )

    case 'removerEtapa':
      return nasEtapas(metas, acao.id, (etapas) => etapas.filter((etapa) => etapa.id !== acao.etapaId))

    case 'marcarDia':
      return metas.map((meta) => (acao.ids.includes(meta.id) ? { ...meta, ultimoDia: acao.today } : meta))

    case 'acompanhar':
      return acompanharTarefas(metas, acao.tasks)

    case 'importar': {
      if (acao.modo === 'substituir') return acao.metas
      const existentes = new Set(metas.map((meta) => meta.id))
      return [...metas, ...acao.metas.filter((meta) => !existentes.has(meta.id))]
    }

    case 'sync':
      return acao.metas

    default:
      return metas
  }
}
