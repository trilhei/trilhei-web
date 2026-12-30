import { createContext, useContext } from 'react'
import type { PeriodChoice } from './goalsReducer'
import type { Goal, GoalDraft, GoalModule, ModuleDraft, Pace } from './model'
import type { ImportMode } from '../tasks/tasksReducer'

export type GoalChanges = { nome: string; periodo?: PeriodChoice | undefined; ritmo?: Pace | null | undefined }

export type GoalsValue = {
  metas: Goal[]
  notSaved: boolean
  corrupted: boolean
  create: (data: GoalDraft) => string | undefined
  edit: (id: string, changes: GoalChanges) => void
  pause: (id: string, pausada: boolean) => void
  complete: (id: string) => void
  reopen: (id: string) => void
  remove: (id: string) => void
  restore: (goal: Goal, index: number) => void
  importGoals: (metas: Goal[], mode: ImportMode) => void
  append: (id: string, modulos: ModuleDraft[]) => void
  setModules: (id: string, modulos: GoalModule[]) => void
  renameModule: (id: string, moduleId: string, nome: string) => void
  moveModule: (id: string, from: number, to: number) => void
  removeModule: (id: string, moduleId: string) => void
  renameStep: (id: string, stepId: string, titulo: string) => void
  moveStep: (id: string, moduleId: string, from: number, to: number) => void
  removeStep: (id: string, stepId: string) => void
  markStep: (id: string, stepId: string, done: boolean) => void
  bringOneMore: (goal: Goal) => void
}

export const GoalsContext = createContext<GoalsValue | null>(null)

export function useGoals() {
  const context = useContext(GoalsContext)
  if (context === null) {
    throw new Error('useGoals must be used inside <GoalsProvider>')
  }
  return context
}
