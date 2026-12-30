import { createContext, useContext } from 'react'
import type { DaySection, Neighbors } from './planning'

export type UndoValue = {
  remove: (id: string) => void
  plan: (id: string, section: DaySection, neighbors?: Neighbors) => void
  offerUndo: (texto: string, undo: () => void) => void
}

export const UndoContext = createContext<UndoValue | null>(null)

export function useActionsWithUndo() {
  const actions = useContext(UndoContext)
  if (actions === null) {
    throw new Error('useActionsWithUndo must be used inside <UndoProvider>')
  }
  return actions
}
