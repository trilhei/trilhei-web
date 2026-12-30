import { GOAL_LIMITS } from './model'

type ReadModule = { nome: string; etapas: string[] }

const MODULE = /^#+\s*/
const BULLET = /^(?:[-*•]\s+|\d+[.)]\s+)?(?:\[[ xX]?\]\s+)?/

export function readList(texto: string, alreadyThere = 0) {
  const modulos: ReadModule[] = []
  const erros: string[] = []
  let etapas = 0

  texto.split('\n').forEach((rawLine, index) => {
    const row = rawLine.trim()
    const isModule = MODULE.test(row)
    const content = row.replace(isModule ? MODULE : BULLET, '').trim()
    if (content === '') return
    if (content.length > GOAL_LIMITS.titulo) {
      erros.push(`Line ${index + 1} is longer than ${GOAL_LIMITS.titulo} characters.`)
      return
    }
    if (isModule) {
      modulos.push({ nome: content, etapas: [] })
      return
    }
    const open = modulos.at(-1)
    if (open === undefined) modulos.push({ nome: '', etapas: [content] })
    else open.etapas.push(content)
    etapas += 1
  })

  const total = etapas + alreadyThere
  if (total > GOAL_LIMITS.etapas) {
    const who = alreadyThere > 0 ? 'The goal would have' : 'The list has'
    erros.push(`${who} ${total} steps. The limit is ${GOAL_LIMITS.etapas}.`)
  }
  return { modulos, etapas, erros }
}
