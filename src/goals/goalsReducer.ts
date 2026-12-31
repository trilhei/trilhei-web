import { arrayMove } from '../lib/arrayMove'
import { followTasks } from './taskLink'
import { fimDoPeriodo, normalizePace, pendingOf } from './model'
import type { ImportMode } from '../tasks/tasksReducer'
import type { Task } from '../tasks/model'
import type { Goal, GoalModule, GoalPeriod, Pace, Step } from './model'

export type PeriodChoice = { periodo: GoalPeriod; next: boolean }

export type GoalsAction =
  | { type: 'criar'; goal: Goal }
  | { type: 'rename'; id: string; nome: string }
  | ({ type: 'setPeriod'; id: string; today: string } & PeriodChoice)
  | { type: 'setPace'; id: string; ritmo: Pace | null }
  | { type: 'pause'; id: string; pausada: boolean }
  | { type: 'complete'; id: string; now: string }
  | { type: 'reopen'; id: string }
  | { type: 'excluir'; id: string }
  | { type: 'devolver'; goal: Goal; index: number }
  | { type: 'acrescentar'; id: string; modulos: GoalModule[] }
  | { type: 'trocarModulos'; id: string; modulos: GoalModule[] }
  | { type: 'renomearModulo'; id: string; moduleId: string; nome: string }
  | { type: 'moverModulo'; id: string; from: number; to: number }
  | { type: 'removerModulo'; id: string; moduleId: string }
  | { type: 'renomearEtapa'; id: string; stepId: string; titulo: string }
  | { type: 'marcarEtapa'; id: string; stepId: string; day: string | null }
  | { type: 'moverEtapa'; id: string; moduleId: string; from: number; to: number }
  | { type: 'removerEtapa'; id: string; stepId: string }
  | { type: 'markDay'; ids: string[]; today: string }
  | { type: 'acompanhar'; tasks: Task[] }
  | { type: 'import'; metas: Goal[]; mode: ImportMode }
  | { type: 'sync'; metas: Goal[] }

const update = (metas: Goal[], id: string, change: (goal: Goal) => Goal) =>
  metas.map((goal) => (goal.id === id ? change(goal) : goal))

const onModules = (metas: Goal[], id: string, change: (modulos: GoalModule[]) => GoalModule[]) =>
  update(metas, id, (goal) => ({ ...goal, modulos: change(goal.modulos) }))

const onSteps = (metas: Goal[], id: string, change: (etapas: Step[]) => Step[]) =>
  onModules(metas, id, (modulos) => modulos.map((module) => ({ ...module, etapas: change(module.etapas) })))

const onStep = (metas: Goal[], { id, stepId }: { id: string; stepId: string }, part: Partial<Step>) =>
  onSteps(metas, id, (etapas) => etapas.map((step) => (step.id === stepId ? { ...step, ...part } : step)))

function mergeModules(currentItems: GoalModule[], newItems: GoalModule[]) {
  const [first, ...rest] = newItems
  const last = currentItems.at(-1)
  if (last === undefined || first === undefined || first.nome !== '') return [...currentItems, ...newItems]
  return [...currentItems.slice(0, -1), { ...last, etapas: [...last.etapas, ...first.etapas] }, ...rest]
}

export function goalsReducer(metas: Goal[], action: GoalsAction): Goal[] {
  switch (action.type) {
    case 'criar':
      return [...metas, action.goal]

    case 'rename': {
      const nome = action.nome.trim()
      return nome === '' ? metas : update(metas, action.id, (goal) => ({ ...goal, nome }))
    }

    case 'setPeriod':
      return update(metas, action.id, (goal) => ({
        ...goal,
        periodo: action.periodo,
        fimDoPeriodo: fimDoPeriodo(action.periodo, action.next, action.today),
      }))

    case 'setPace':
      return update(metas, action.id, (goal) => ({ ...goal, ritmo: normalizePace(action.ritmo), ultimoDia: null }))

    case 'pause':
      return update(metas, action.id, (goal) => ({ ...goal, pausada: action.pausada }))

    case 'complete':
      return update(metas, action.id, (goal) => ({ ...goal, concluidaEm: action.now }))

    case 'reopen':
      return update(metas, action.id, (goal) => ({ ...goal, concluidaEm: null }))

    case 'excluir':
      return metas.filter((goal) => goal.id !== action.id)

    case 'devolver':
      if (metas.some((goal) => goal.id === action.goal.id)) return metas
      return [...metas.slice(0, action.index), action.goal, ...metas.slice(action.index)]

    case 'acrescentar':
      return update(metas, action.id, (goal) => ({
        ...goal,
        modulos: mergeModules(goal.modulos, action.modulos),
        // With a pending step, clearing it would bring back the one the person moved to Later today
        ultimoDia: pendingOf(goal).length === 0 ? null : goal.ultimoDia,
      }))

    case 'trocarModulos':
      return onModules(metas, action.id, () => action.modulos)

    case 'renomearModulo':
      return onModules(metas, action.id, (modulos) =>
        modulos.map((module) => (module.id === action.moduleId ? { ...module, nome: action.nome.trim() } : module)),
      )

    case 'moverModulo':
      return onModules(metas, action.id, (modulos) => arrayMove(modulos, action.from, action.to))

    case 'removerModulo':
      return onModules(metas, action.id, (modulos) => modulos.filter((module) => module.id !== action.moduleId))

    case 'renomearEtapa': {
      const titulo = action.titulo.trim()
      return titulo === '' ? metas : onStep(metas, action, { titulo })
    }

    case 'marcarEtapa':
      return onStep(metas, action, { feitaEm: action.day })

    case 'moverEtapa':
      return onModules(metas, action.id, (modulos) =>
        modulos.map((module) =>
          module.id === action.moduleId
            ? { ...module, etapas: arrayMove(module.etapas, action.from, action.to) }
            : module,
        ),
      )

    case 'removerEtapa':
      return onSteps(metas, action.id, (etapas) => etapas.filter((step) => step.id !== action.stepId))

    case 'markDay':
      return metas.map((goal) => (action.ids.includes(goal.id) ? { ...goal, ultimoDia: action.today } : goal))

    case 'acompanhar':
      return followTasks(metas, action.tasks)

    case 'import': {
      if (action.mode === 'replace') return action.metas
      const existing = new Set(metas.map((goal) => goal.id))
      return [...metas, ...action.metas.filter((goal) => !existing.has(goal.id))]
    }

    case 'sync':
      return action.metas

    default:
      return metas
  }
}
