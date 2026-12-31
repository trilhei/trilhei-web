import { STAGES } from '../cards/schedule'
import { addDays } from '../lib/dates'
import { LIMITS, createTask } from './model'
import type { ReviewInterval } from '../cards/schedule'
import type { Task } from './model'

const PREFIX = 'Review: '
const TOMORROW: ReviewInterval = 1

// The first option is the suggestion. An empty list means the sequence is over
export function reviewOptions({ reviewDays }: Pick<Task, 'reviewDays'>): ReviewInterval[] {
  const passo = reviewDays === null ? 0 : STAGES.indexOf(reviewDays) + 1
  if (passo === STAGES.length) return []
  return [...new Set([STAGES[passo], TOMORROW, STAGES[passo + 1]])].filter((dias) => dias !== undefined)
}

function reviewTitle(title: string) {
  const original = title.startsWith(PREFIX) ? title.slice(PREFIX.length) : title
  // The cut can fall in the middle of an emoji, which takes two positions
  return `${PREFIX}${original}`.slice(0, LIMITS.titulo).replace(/[\uD800-\uDBFF]$/, '')
}

export type NewReview = { id: string; dias: ReviewInterval; today: string; now: string }

export function createReview(task: Task, { id, dias, today, now }: NewReview) {
  return createTask(reviewTitle(task.title), task.description, now, id, {
    dueDate: addDays(today, dias),
    study: true,
    reviewDays: dias,
  })
}
