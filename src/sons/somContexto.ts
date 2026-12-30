import { createContext, useContext } from 'react'
import type { FocusSound } from '../sounds/preference'

export type SoundValue = { sound: FocusSound; mudarSom: (part: Partial<FocusSound>) => void }

export const SomContext = createContext<SoundValue | null>(null)

export function useSom() {
  const context = useContext(SomContext)
  if (context === null) throw new Error('useSound must be used inside <SoundProvider>')
  return context
}
