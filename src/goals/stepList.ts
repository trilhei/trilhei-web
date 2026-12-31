import { GOAL_LIMITS } from './model'
import type { Texts } from '../language/en'

type ReadModule = { name: string; steps: string[] }

export type ListError =
  | { code: 'lineTooLong'; line: number; limit: number }
  | { code: 'listTooLong' | 'goalTooLong'; steps: number; limit: number }

const MODULE = /^#+\s*/
const BULLET = /^(?:[-*•]\s+|\d+[.)]\s+)?(?:\[[ xX]?\]\s+)?/

export function readList(text: string, alreadyThere = 0) {
  const modules: ReadModule[] = []
  const errors: ListError[] = []
  let steps = 0

  text.split('\n').forEach((rawLine, index) => {
    const row = rawLine.trim()
    const isModule = MODULE.test(row)
    const content = row.replace(isModule ? MODULE : BULLET, '').trim()
    if (content === '') return
    if (content.length > GOAL_LIMITS.title) {
      errors.push({ code: 'lineTooLong', line: index + 1, limit: GOAL_LIMITS.title })
      return
    }
    if (isModule) {
      modules.push({ name: content, steps: [] })
      return
    }
    const open = modules.at(-1)
    if (open === undefined) modules.push({ name: '', steps: [content] })
    else open.steps.push(content)
    steps += 1
  })

  const total = steps + alreadyThere
  if (total > GOAL_LIMITS.steps) {
    errors.push({ code: alreadyThere > 0 ? 'goalTooLong' : 'listTooLong', steps: total, limit: GOAL_LIMITS.steps })
  }
  return { modules, steps, errors }
}

export const listError = (error: ListError, t: Texts) =>
  error.code === 'lineTooLong'
    ? t.goals.lineTooLong(error.line, error.limit)
    : t.goals[error.code](error.steps, error.limit)
