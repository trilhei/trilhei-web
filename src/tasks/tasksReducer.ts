import { arrayMove } from '../lib/arrayMove'
import { isValidDay } from '../lib/dates'
import { FOCUS_MINUTES } from '../pomodoro/pomodoro'
import { stepTaskId } from '../goals/taskLink'
import { LIMITS, PRIORITIES, createSubtask, createTask, isRepetition } from './model'
import { undoPlan, inSection, plan } from './planning'
import { routineDay } from './dueDate'
import { complete, reopen } from './repetition'
import { createReview } from './review'
import { isOneOf } from '../lib/isOneOf'
import type { ReviewInterval } from '../cards/schedule'
import type { Texts } from '../language/en'
import type { FocusMinutes } from '../pomodoro/pomodoro'
import type { Priority, Subtask, Task } from './model'
import type { DaySection, Neighbors } from './planning'
import type { Repetition } from './dueDate'

export type ImportMode = 'merge' | 'replace'

export type StepToPlace = { id: string; title: string }

type PlaceSteps = { steps: StepToPlace[]; today: string; now: string }

export type TasksAction =
  | {
      type: 'add'
      title: string
      description: string
      dueDate?: string | null
      repeat?: Repetition | null
      now: string
      id?: string
    }
  | { type: 'toggle'; id: string; now: string; nextId: string }
  | { type: 'remove'; id: string }
  | { type: 'restore'; task: Task; index: number }
  | { type: 'import'; tasks: Task[]; mode: ImportMode }
  | { type: 'sync'; tasks: Task[] }
  | { type: 'setTitle'; id: string; title: string }
  | { type: 'setDescription'; id: string; description: string }
  | ({ type: 'placeSteps' } & PlaceSteps)
  | ({ type: 'plan'; id: string; section: DaySection; today: string } & Neighbors)
  | { type: 'unplan'; id: string; todaySince: string | null; dueDate: string | null; index: number }
  | { type: 'setDue'; id: string; day: string | null }
  | { type: 'setRepeat'; id: string; repeat: Repetition | null }
  | { type: 'setPriority'; id: string; priority: Priority }
  | { type: 'setEstimate'; id: string; value: number }
  | { type: 'setFocusMinutes'; id: string; minutes: FocusMinutes }
  | { type: 'setStudy'; id: string; study: boolean }
  | { type: 'addReview'; id: string; newId: string; days: ReviewInterval; today: string; now: string; t: Texts }
  | { type: 'addSubtask'; id: string; title: string; subId?: string }
  | { type: 'toggleSubtask'; id: string; subId: string }
  | { type: 'removeSubtask'; id: string; subId: string }
  | { type: 'moveSubtask'; id: string; from: number; to: number }
  | { type: 'incrementPomodoro'; id: string }

function update(tasks: Task[], id: string, change: (task: Task) => Task) {
  return tasks.map((task) => (task.id === id ? change(task) : task))
}

function updateSubtasks(tasks: Task[], id: string, change: (subtasks: Subtask[]) => Subtask[]) {
  return update(tasks, id, (task) => ({ ...task, subtasks: change(task.subtasks) }))
}

const clampEstimate = (value: number) => Math.min(LIMITS.pomodorosMax, Math.max(LIMITS.pomodorosMin, Math.round(value)))

function placeSteps(tasks: Task[], { steps, today, now }: PlaceSteps) {
  const existing = new Map(tasks.map((task) => [task.id, task]))
  const newItems = steps
    .filter(({ id }) => !existing.has(stepTaskId(id)))
    .map(({ id, title }) => ({ ...createTask(title, '', now, stepTaskId(id)), stepId: id, todaySince: today }))
  const toBring = new Set(steps.map(({ id }) => stepTaskId(id)))
  const currentItems = tasks.map((task) => (toBring.has(task.id) ? inSection(task, 'today', today) : task))
  const nothingChanged = newItems.length === 0 && currentItems.every((task, index) => task === tasks[index])
  return nothingChanged ? tasks : [...currentItems, ...newItems]
}

export function tasksReducer(tasks: Task[], action: TasksAction): Task[] {
  switch (action.type) {
    case 'add':
      return [
        ...tasks,
        createTask(action.title, action.description, action.now, action.id, {
          dueDate: action.dueDate,
          repeat: action.repeat,
        }),
      ]

    case 'toggle': {
      const task = tasks.find(({ id }) => id === action.id)
      if (task === undefined) return tasks
      return task.completed ? reopen(tasks, task) : complete(tasks, task, action.now, action.nextId)
    }

    case 'remove':
      return tasks.filter((task) => task.id !== action.id)

    case 'restore':
      if (tasks.some((task) => task.id === action.task.id)) return tasks
      return [...tasks.slice(0, action.index), action.task, ...tasks.slice(action.index)]

    case 'import': {
      if (action.mode === 'replace') return action.tasks
      const existing = new Set(tasks.map((task) => task.id))
      return [...tasks, ...action.tasks.filter((task) => !existing.has(task.id))]
    }

    case 'sync':
      return action.tasks

    case 'setTitle': {
      const title = action.title.trim()
      if (title === '') return tasks
      return update(tasks, action.id, (task) => ({ ...task, title }))
    }

    case 'setDescription':
      return update(tasks, action.id, (task) => ({ ...task, description: action.description.trim() }))

    case 'placeSteps':
      return placeSteps(tasks, action)

    case 'plan':
      return plan(tasks, action)

    case 'unplan':
      return undoPlan(tasks, action)

    case 'setDue':
      if (action.day === null) {
        return update(tasks, action.id, (task) => ({
          ...task,
          dueDate: null,
          repeat: null,
          ...routineDay(null, null),
        }))
      }
      if (!isValidDay(action.day)) return tasks
      return update(tasks, action.id, (task) => ({
        ...task,
        dueDate: action.day,
        ...routineDay(task.repeat, action.day),
      }))

    case 'setRepeat':
      if (action.repeat !== null && !isRepetition(action.repeat)) return tasks
      return update(tasks, action.id, (task) =>
        task.dueDate === null ? task : { ...task, repeat: action.repeat, ...routineDay(action.repeat, task.dueDate) },
      )

    case 'setPriority':
      if (!isOneOf(PRIORITIES, action.priority)) return tasks
      return update(tasks, action.id, (task) => ({ ...task, priority: action.priority }))

    case 'setEstimate':
      if (!Number.isFinite(action.value)) return tasks
      return update(tasks, action.id, (task) => ({
        ...task,
        pomodorosEstimated: clampEstimate(action.value),
      }))

    case 'setFocusMinutes':
      if (!isOneOf(FOCUS_MINUTES, action.minutes)) return tasks
      return update(tasks, action.id, (task) => ({ ...task, focusMinutes: action.minutes }))

    case 'setStudy':
      return update(tasks, action.id, (task) => ({ ...task, study: action.study }))

    case 'addReview': {
      const task = tasks.find(({ id }) => id === action.id)
      if (task === undefined) return tasks
      const { newId, days, today, now, t } = action
      return [...tasks, createReview(task, { id: newId, days, today, now }, t)]
    }

    case 'addSubtask': {
      const title = action.title.trim()
      if (title === '') return tasks
      return updateSubtasks(tasks, action.id, (subtasks) => [...subtasks, createSubtask(title, action.subId)])
    }

    case 'toggleSubtask':
      return updateSubtasks(tasks, action.id, (subtasks) =>
        subtasks.map((sub) => (sub.id === action.subId ? { ...sub, done: !sub.done } : sub)),
      )

    case 'removeSubtask':
      return updateSubtasks(tasks, action.id, (subtasks) => subtasks.filter((sub) => sub.id !== action.subId))

    case 'moveSubtask':
      return updateSubtasks(tasks, action.id, (subtasks) => arrayMove(subtasks, action.from, action.to))

    case 'incrementPomodoro':
      return update(tasks, action.id, (task) => ({
        ...task,
        pomodorosDone: task.pomodorosDone + 1,
      }))

    default:
      return tasks
  }
}
