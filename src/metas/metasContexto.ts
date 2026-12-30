import { createContext, useContext } from 'react'
import type { PeriodChoice } from '../goals/goalsReducer'
import type { Goal, GoalDraft, GoalModule, ModuleDraft, Pace } from '../goals/model'
import type { ImportMode } from '../tasks/tasksReducer'

export type GoalChanges = { nome: string; periodo?: PeriodChoice | undefined; ritmo?: Pace | null | undefined }

export type GoalsValue = {
  metas: Goal[]
  naoSalvo: boolean
  corrupted: boolean
  criar: (data: GoalDraft) => string | undefined
  editar: (id: string, changes: GoalChanges) => void
  pause: (id: string, pausada: boolean) => void
  complete: (id: string) => void
  reopen: (id: string) => void
  excluir: (id: string) => void
  restore: (goal: Goal, index: number) => void
  importarMetas: (metas: Goal[], mode: ImportMode) => void
  acrescentar: (id: string, modulos: ModuleDraft[]) => void
  trocarModulos: (id: string, modulos: GoalModule[]) => void
  renomearModulo: (id: string, moduleId: string, nome: string) => void
  moverModulo: (id: string, from: number, to: number) => void
  removerModulo: (id: string, moduleId: string) => void
  renomearEtapa: (id: string, stepId: string, titulo: string) => void
  moverEtapa: (id: string, moduleId: string, from: number, to: number) => void
  removerEtapa: (id: string, stepId: string) => void
  marcarEtapa: (id: string, stepId: string, done: boolean) => void
  trazerMaisUma: (goal: Goal) => void
}

export const MetasContext = createContext<GoalsValue | null>(null)

export function useMetas() {
  const context = useContext(MetasContext)
  if (context === null) {
    throw new Error('useGoals must be used inside <GoalsProvider>')
  }
  return context
}
