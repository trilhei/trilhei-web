import { describe, expect, it } from 'vitest'
import { advance, start, answerItem } from '@/cards/sessionProgress'

const item = (id) => ({ cartao: { id } })
const passo = (state, certo) => advance(answerItem(state, certo))
const daVez = ({ queue }) => queue[0]?.cartao.id

describe('andamento da sessão', () => {
  it('o cartão errado volta no fim da fila até ser acertado', () => {
    let state = start([item('a'), item('b')])
    state = passo(state, false)
    expect(daVez(state)).toBe('b')
    state = passo(state, true)
    expect(daVez(state)).toBe('a')
    state = passo(state, false)
    expect(daVez(state)).toBe('a')
    state = passo(state, true)
    expect(state).toMatchObject({ queue: [], doneCount: 2, total: 2 })
  })

  it('só a primeira resposta conta como certa ou errada', () => {
    let state = passo(start([item('a')]), false)
    state = passo(state, true)
    expect(state.firstOnes).toEqual({ a: false })
  })

  it('uma segunda resposta antes de avançar não muda nada', () => {
    const respondido = answerItem(start([item('a')]), true)
    expect(answerItem(respondido, false)).toBe(respondido)
  })

  it('avançar sem ter respondido não muda nada', () => {
    const state = start([item('a')])
    expect(advance(state)).toBe(state)
  })

  it('lista os errados na ordem em que apareceram, uma vez cada', () => {
    let state = start([item('9'), item('b'), item('1')])
    state = passo(state, false)
    state = passo(state, true)
    state = passo(state, false)
    state = passo(state, false)
    expect(state.missed.map(({ id }) => id)).toEqual(['9', '1'])
  })

  it('não altera o estado anterior', () => {
    const state = Object.freeze({ ...start([item('a')]) })
    Object.freeze(state.queue)
    expect(() => passo(state, false)).not.toThrow()
    expect(state.queue).toHaveLength(1)
  })
})
