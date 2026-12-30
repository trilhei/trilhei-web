import { createContext, useContext } from 'react'
import type { FocusSound } from './preference'

export type SoundValue = { sound: FocusSound; changeSound: (part: Partial<FocusSound>) => void }

export const SoundContext = createContext<SoundValue | null>(null)

export function useSound() {
  const context = useContext(SoundContext)
  if (context === null) throw new Error('useSound must be used inside <SoundProvider>')
  return context
}
