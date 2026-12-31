import type { AnswerRecord } from '@/cards/answers'
import type { Card, ReviewPreferences } from '@/cards/model'
import type { CardReviews } from '@/cards/schedule'
import type { FocusSession } from '@/focuses/focuses'
import type { Goal } from '@/goals/model'
import type { Timers } from '@/pomodoro/timers'
import type { FocusSound } from '@/sounds/focusSound'
import type { Task } from '@/tasks/model'

// O que o app guarda no aparelho, por chave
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

// Nada gravado volta como null, e o teste que espera algo falha sozinho
export const readSaved = <K extends keyof Saved>(key: K): Saved[K] => JSON.parse(localStorage.getItem(key) ?? 'null')
