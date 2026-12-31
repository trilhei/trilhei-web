import { STAGES } from '../cards/schedule'
import { addDays } from '../lib/dates'
import { LIMITS, createTask } from './model'
import type { ReviewInterval } from '../cards/schedule'
import type { Texts } from '../language/en'
import type { Task } from './model'

// Os dois idiomas, porque a revisão anterior pode ter sido criada no outro
const PREFIX = /^((Review|Revisão): )+/
const TOMORROW: ReviewInterval = 1

// A primeira opção é a sugestão. Uma lista vazia quer dizer que a sequência acabou
export function reviewOptions({ reviewDays }: Pick<Task, 'reviewDays'>): ReviewInterval[] {
  const stage = reviewDays === null ? 0 : STAGES.indexOf(reviewDays) + 1
  if (stage === STAGES.length) return []
  return [...new Set([STAGES[stage], TOMORROW, STAGES[stage + 1]])].filter((days) => days !== undefined)
}

function reviewTitle(title: string, t: Texts) {
  const review = t.tasks.reviewOf(title.replace(PREFIX, ''))
  // O corte pode cair no meio de um emoji, que ocupa duas posições
  return review.slice(0, LIMITS.title).replace(/[\uD800-\uDBFF]$/, '')
}

export type NewReview = { id: string; days: ReviewInterval; today: string; now: string }

export function createReview(task: Task, { id, days, today, now }: NewReview, t: Texts) {
  return createTask(reviewTitle(task.title, t), task.description, now, id, {
    dueDate: addDays(today, days),
    study: true,
    reviewDays: days,
  })
}
