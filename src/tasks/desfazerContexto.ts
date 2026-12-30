import { createContext, useContext } from 'react'
import type { DaySection, Neighbors } from './planning'

export type UndoValue = {
  excluir: (id: string) => void
  plan: (id: string, section: DaySection, vizinhos?: Neighbors) => void
  oferecerDesfazer: (texto: string, desfazer: () => void) => void
}

export const DesfazerContext = createContext<UndoValue | null>(null)

export function useAcoesComDesfazer() {
  const acoes = useContext(DesfazerContext)
  if (acoes === null) {
    throw new Error('useActionsWithUndo must be used inside <UndoProvider>')
  }
  return acoes
}
