import { arrayMove } from '../lib/arrayMove'
import { followTasks } from './taskLink'
import { endOfPeriod, normalizePace, pendingOf } from './model'
import type { ImportMode } from '../tasks/tasksReducer'
import type { Task } from '../tasks/model'
import type { Goal, GoalModule, GoalPeriod, Pace, Step } from './model'

export type PeriodChoice = { period: GoalPeriod; next: boolean }

export type GoalsAction =
  | { type: 'create'; goal: Goal }
  | { type: 'rename'; id: string; name: string }
  | ({ type: 'setPeriod'; id: string; today: string } & PeriodChoice)
  | { type: 'setPace'; id: string; pace: Pace | null }
  | { type: 'pause'; id: string; paused: boolean }
  | { type: 'complete'; id: string; now: string }
  | { type: 'reopen'; id: string }
  | { type: 'remove'; id: string }
  | { type: 'restore'; goal: Goal; index: number }
  | { type: 'append'; id: string; modules: GoalModule[] }
  | { type: 'setModules'; id: string; modules: GoalModule[] }
  | { type: 'renameModule'; id: string; moduleId: string; name: string }
  | { type: 'moveModule'; id: string; from: number; to: number }
  | { type: 'removeModule'; id: string; moduleId: string }
  | { type: 'renameStep'; id: string; stepId: string; title: string }
  | { type: 'markStep'; id: string; stepId: string; day: string | null }
  | { type: 'moveStep'; id: string; moduleId: string; from: number; to: number }
  | { type: 'removeStep'; id: string; stepId: string }
  | { type: 'markDay'; ids: string[]; today: string }
  | { type: 'follow'; tasks: Task[] }
  | { type: 'import'; goals: Goal[]; mode: ImportMode }
  | { type: 'sync'; goals: Goal[] }

const update = (goals: Goal[], id: string, change: (goal: Goal) => Goal) =>
  goals.map((goal) => (goal.id === id ? change(goal) : goal))

const onModules = (goals: Goal[], id: string, change: (modules: GoalModule[]) => GoalModule[]) =>
  update(goals, id, (goal) => ({ ...goal, modules: change(goal.modules) }))

const onSteps = (goals: Goal[], id: string, change: (steps: Step[]) => Step[]) =>
  onModules(goals, id, (modules) => modules.map((module) => ({ ...module, steps: change(module.steps) })))

const onStep = (goals: Goal[], { id, stepId }: { id: string; stepId: string }, part: Partial<Step>) =>
  onSteps(goals, id, (steps) => steps.map((step) => (step.id === stepId ? { ...step, ...part } : step)))

function mergeModules(currentItems: GoalModule[], newItems: GoalModule[]) {
  const [first, ...rest] = newItems
  const last = currentItems.at(-1)
  if (last === undefined || first === undefined || first.name !== '') return [...currentItems, ...newItems]
  return [...currentItems.slice(0, -1), { ...last, steps: [...last.steps, ...first.steps] }, ...rest]
}

export function goalsReducer(goals: Goal[], action: GoalsAction): Goal[] {
  switch (action.type) {
    case 'create':
      return [...goals, action.goal]

    case 'rename': {
      const name = action.name.trim()
      return name === '' ? goals : update(goals, action.id, (goal) => ({ ...goal, name }))
    }

    case 'setPeriod':
      return update(goals, action.id, (goal) => ({
        ...goal,
        period: action.period,
        endDate: endOfPeriod(action.period, action.next, action.today),
      }))

    case 'setPace':
      return update(goals, action.id, (goal) => ({ ...goal, pace: normalizePace(action.pace), lastDate: null }))

    case 'pause':
      return update(goals, action.id, (goal) => ({ ...goal, paused: action.paused }))

    case 'complete':
      return update(goals, action.id, (goal) => ({ ...goal, completedAt: action.now }))

    case 'reopen':
      return update(goals, action.id, (goal) => ({ ...goal, completedAt: null }))

    case 'remove':
      return goals.filter((goal) => goal.id !== action.id)

    case 'restore':
      if (goals.some((goal) => goal.id === action.goal.id)) return goals
      return [...goals.slice(0, action.index), action.goal, ...goals.slice(action.index)]

    case 'append':
      return update(goals, action.id, (goal) => ({
        ...goal,
        modules: mergeModules(goal.modules, action.modules),
        // With a pending step, clearing it would bring back the one the person moved to Later today
        lastDate: pendingOf(goal).length === 0 ? null : goal.lastDate,
      }))

    case 'setModules':
      return onModules(goals, action.id, () => action.modules)

    case 'renameModule':
      return onModules(goals, action.id, (modules) =>
        modules.map((module) => (module.id === action.moduleId ? { ...module, name: action.name.trim() } : module)),
      )

    case 'moveModule':
      return onModules(goals, action.id, (modules) => arrayMove(modules, action.from, action.to))

    case 'removeModule':
      return onModules(goals, action.id, (modules) => modules.filter((module) => module.id !== action.moduleId))

    case 'renameStep': {
      const title = action.title.trim()
      return title === '' ? goals : onStep(goals, action, { title })
    }

    case 'markStep':
      return onStep(goals, action, { doneDate: action.day })

    case 'moveStep':
      return onModules(goals, action.id, (modules) =>
        modules.map((module) =>
          module.id === action.moduleId
            ? { ...module, steps: arrayMove(module.steps, action.from, action.to) }
            : module,
        ),
      )

    case 'removeStep':
      return onSteps(goals, action.id, (steps) => steps.filter((step) => step.id !== action.stepId))

    case 'markDay':
      return goals.map((goal) => (action.ids.includes(goal.id) ? { ...goal, lastDate: action.today } : goal))

    case 'follow':
      return followTasks(goals, action.tasks)

    case 'import': {
      if (action.mode === 'replace') return action.goals
      const existing = new Set(goals.map((goal) => goal.id))
      return [...goals, ...action.goals.filter((goal) => !existing.has(goal.id))]
    }

    case 'sync':
      return action.goals

    default:
      return goals
  }
}
