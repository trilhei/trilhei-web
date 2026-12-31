import { STAGES } from '../cards/schedule'
import { addDays } from '../lib/dates'
import { LIMITS, createTask } from './model'
import type { ReviewInterval } from '../cards/schedule'
import type { Task } from './model'

const PREFIX = 'Review: '
const TOMORROW: ReviewInterval = 1

// A primeira opção é a sugestão. Uma lista vazia quer dizer que a sequência acabou
export function reviewOptions({ reviewDays }: Pick<Task, 'reviewDays'>): ReviewInterval[] {
  const stage = reviewDays === null ? 0 : STAGES.indexOf(reviewDays) + 1
  if (stage === STAGES.length) return []
  return [...new Set([STAGES[stage], TOMORROW, STAGES[stage + 1]])].filter((days) => days !== undefined)
}

function reviewTitle(title: string) {
  const original = title.startsWith(PREFIX) ? title.slice(PREFIX.length) : title
  // O corte pode cair no meio de um emoji, que ocupa duas posições
  return `${PREFIX}${original}`.slice(0, LIMITS.title).replace(/[\uD800-\uDBFF]$/, '')
}

export type NewReview = { id: string; days: ReviewInterval; today: string; now: string }

export function createReview(task: Task, { id, days, today, now }: NewReview) {
  return createTask(reviewTitle(task.title), task.description, now, id, {
    dueDate: addDays(today, days),
    study: true,
    reviewDays: days,
  })
}
