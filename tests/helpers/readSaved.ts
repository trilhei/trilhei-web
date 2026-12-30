import type { AnswerRecord } from '@/cards/answers'
import type { Card, ReviewPreferences } from '@/cards/model'
import type { CardReviews } from '@/cards/schedule'
import type { FocusSession } from '@/focuses/focuses'
import type { Goal } from '@/goals/model'
import type { Timers } from '@/pomodoro/timers'
import type { FocusSound } from '@/sounds/focusSound'
import type { Task } from '@/tasks/model'

// What the app keeps on the device, by key
export type Saved = {
  tasks: Task[]
  tasks_backup: Task[]
  goals: Goal[]
  goals_backup: Goal[]
  focusSessions: FocusSession[]
  cards: Card[]
  cardReviews: CardReviews
  reviewAnswers: AnswerRecord[]
  reviewPreferences: ReviewPreferences
  pomodoro: Timers
  sound: FocusSound
}

// Nothing saved comes back as null, and the test that expects something fails by itself
export const readSaved = <K extends keyof Saved>(key: K): Saved[K] => JSON.parse(localStorage.getItem(key) ?? 'null')
