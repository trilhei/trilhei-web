import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react'
import { v4 } from 'uuid'
import { useOtherTab } from '../hooks/useOtherTab'
import { localDay } from '../lib/dates'
import { normalizeTasks } from './model'
import { loadTasks, saveTasks } from './storage'
import { tasksReducer } from './tasksReducer'
import type { ReactNode } from 'react'
import type { ReviewInterval } from '../cards/schedule'
import type { Texts } from '../language/en'
import type { FocusMinutes } from '../pomodoro/pomodoro'
import type { Repetition } from './dueDate'
import type { Priority, Task } from './model'
import type { DaySection, Neighbors } from './planning'
import type { ImportMode, StepToPlace } from './tasksReducer'

type NewTaskFields = { description?: string; dueDate?: string | null; repeat?: Repetition | null }

export type TasksValue = {
  tasks: Task[]
  notSaved: boolean
  getTask: (id: string) => Task | undefined
  addTask: (title: string, fields?: NewTaskFields) => void
  // A tarefa de estudo que acabou de ser concluída e espera a escolha de uma revisão
  completedStudy: string | null
  closeCompletedStudy: () => void
  toggleTask: (id: string) => void
  addReview: (id: string, days: ReviewInterval, t: Texts) => string
  removeTask: (id: string) => void
  restoreTask: (task: Task, index: number) => void
  importTasks: (tasks: Task[], mode: ImportMode) => void
  setTitle: (id: string, title: string) => void
  setDescription: (id: string, description: string) => void
  placeSteps: (steps: StepToPlace[]) => void
  planTask: (id: string, section: DaySection, neighbors?: Neighbors) => void
  unplanTask: (task: Pick<Task, 'id' | 'todaySince' | 'dueDate'>, index: number) => void
  setDue: (id: string, day: string | null) => void
  setRepeat: (id: string, repeat: Repetition | null) => void
  setPriority: (id: string, priority: Priority) => void
  setEstimate: (id: string, value: number) => void
  setFocusMinutes: (id: string, minutes: FocusMinutes) => void
  setStudy: (id: string, study: boolean) => void
  addSubtask: (id: string, title: string) => void
  toggleSubtask: (id: string, subId: string) => void
  removeSubtask: (id: string, subId: string) => void
  moveSubtask: (id: string, from: number, to: number) => void
  incrementPomodoro: (id: string) => void
}

const TasksContext = createContext<TasksValue | null>(null)

export type ProviderProps = { storage?: Storage | undefined; children?: ReactNode }

const nowIso = () => new Date().toISOString()

export function TasksProvider({ storage = window.localStorage, children }: ProviderProps) {
  const [tasks, dispatch] = useReducer(tasksReducer, storage, (s) => loadTasks(s, nowIso()))

  const [notSaved, setNotSaved] = useState(false)
  const [completedStudy, setCompletedStudy] = useState<string | null>(null)

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- o resultado só existe depois de gravar no navegador
    setNotSaved(!saveTasks(storage, tasks))
  }, [storage, tasks])

  useOtherTab(storage, 'tasks', (value) => {
    if (Array.isArray(value)) dispatch({ type: 'sync', tasks: normalizeTasks(value, nowIso()) })
  })

  const closeCompletedStudy = useCallback(() => setCompletedStudy(null), [])

  const placeSteps = useCallback(
    (steps: StepToPlace[]) => dispatch({ type: 'placeSteps', steps, today: localDay(Date.now()), now: nowIso() }),
    [],
  )

  const value = useMemo<TasksValue>(
    () => ({
      tasks,
      notSaved,
      getTask: (id) => tasks.find((task) => task.id === id),
      addTask: (title, { description = '', dueDate = null, repeat = null } = {}) =>
        dispatch({ type: 'add', title, description, dueDate, repeat, now: nowIso(), id: v4() }),
      completedStudy,
      closeCompletedStudy,
      toggleTask(id) {
        const task = tasks.find((other) => other.id === id)
        setCompletedStudy(task?.study && !task.completed ? id : null)
        dispatch({ type: 'toggle', id, now: nowIso(), nextId: v4() })
      },
      addReview(id, days, t) {
        const newId = v4()
        dispatch({ type: 'addReview', id, days, newId, today: localDay(Date.now()), now: nowIso(), t })
        return newId
      },
      removeTask: (id) => dispatch({ type: 'remove', id }),
      restoreTask: (task, index) => dispatch({ type: 'restore', task, index }),
      importTasks: (imported, mode) => dispatch({ type: 'import', tasks: imported, mode }),
      setTitle: (id, title) => dispatch({ type: 'setTitle', id, title }),
      setDescription: (id, description) => dispatch({ type: 'setDescription', id, description }),
      placeSteps,
      planTask: (id, section, { beforeId, afterId } = {}) =>
        dispatch({ type: 'plan', id, section, beforeId, afterId, today: localDay(Date.now()) }),
      unplanTask: ({ id, todaySince, dueDate }, index) => dispatch({ type: 'unplan', id, todaySince, dueDate, index }),
      setDue: (id, day) => dispatch({ type: 'setDue', id, day }),
      setRepeat: (id, repeat) => dispatch({ type: 'setRepeat', id, repeat }),
      setPriority: (id, priority) => dispatch({ type: 'setPriority', id, priority }),
      setEstimate: (id, value) => dispatch({ type: 'setEstimate', id, value }),
      setFocusMinutes: (id, minutes) => dispatch({ type: 'setFocusMinutes', id, minutes }),
      setStudy: (id, study) => dispatch({ type: 'setStudy', id, study }),
      addSubtask: (id, title) => dispatch({ type: 'addSubtask', id, title, subId: v4() }),
      toggleSubtask: (id, subId) => dispatch({ type: 'toggleSubtask', id, subId }),
      removeSubtask: (id, subId) => dispatch({ type: 'removeSubtask', id, subId }),
      moveSubtask: (id, from, to) => dispatch({ type: 'moveSubtask', id, from, to }),
      incrementPomodoro: (id) => dispatch({ type: 'incrementPomodoro', id }),
    }),
    [tasks, notSaved, completedStudy, closeCompletedStudy, placeSteps],
  )

  return <TasksContext.Provider value={value}>{children}</TasksContext.Provider>
}

export function useTasks() {
  const context = useContext(TasksContext)
  if (context === null) {
    throw new Error('useTasks must be used inside <TasksProvider>')
  }
  return context
}
