import { createContext } from 'react'
import type { KeptTimer, Timers } from './timers'

export type TimersValue = {
  timers: Timers
  // Returns the function that stops listening
  listenToNotices: (listener: () => void) => () => void
  start: (id: string) => void
  pause: (id: string) => void
  reset: (id: string) => void
  skip: (id: string) => void
  keep: (id: string) => KeptTimer | null
  restore: (id: string, kept: KeptTimer | null) => void
  backToFocus: (id: string) => void
  endSession: (id: string) => void
}

export const TimersContext = createContext<TimersValue | null>(null)
export const ClockContext = createContext(0)
