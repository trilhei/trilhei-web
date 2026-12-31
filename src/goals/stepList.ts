import { GOAL_LIMITS } from './model'

type ReadModule = { name: string; steps: string[] }

const MODULE = /^#+\s*/
const BULLET = /^(?:[-*•]\s+|\d+[.)]\s+)?(?:\[[ xX]?\]\s+)?/

export function readList(text: string, alreadyThere = 0) {
  const modules: ReadModule[] = []
  const errors: string[] = []
  let steps = 0

  text.split('\n').forEach((rawLine, index) => {
    const row = rawLine.trim()
    const isModule = MODULE.test(row)
    const content = row.replace(isModule ? MODULE : BULLET, '').trim()
    if (content === '') return
    if (content.length > GOAL_LIMITS.title) {
      errors.push(`Line ${index + 1} is longer than ${GOAL_LIMITS.title} characters.`)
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
    const who = alreadyThere > 0 ? 'The goal would have' : 'The list has'
    errors.push(`${who} ${total} steps. The limit is ${GOAL_LIMITS.steps}.`)
  }
  return { modules, steps, errors }
}
