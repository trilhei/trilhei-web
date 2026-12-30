import { describe, expect, it } from 'vitest'
import { advance, start, answerItem } from '@/cards/sessionProgress'
import type { SessionItem } from '@/cards/session'
import type { SessionProgress } from '@/cards/sessionProgress'

const item = (id: string) => ({ card: { id } }) as SessionItem
const stage = (state: SessionProgress, correct: boolean) => advance(answerItem(state, correct))
const currentId = ({ queue }: SessionProgress) => queue[0]?.card.id

describe('andamento da sessão', () => {
  it('o cartão errado volta no fim da fila até ser acertado', () => {
    let state = start([item('a'), item('b')])
    state = stage(state, false)
    expect(currentId(state)).toBe('b')
    state = stage(state, true)
    expect(currentId(state)).toBe('a')
    state = stage(state, false)
    expect(currentId(state)).toBe('a')
    state = stage(state, true)
    expect(state).toMatchObject({ queue: [], doneCount: 2, total: 2 })
  })

  it('só a primeira resposta conta como certa ou errada', () => {
    let state = stage(start([item('a')]), false)
    state = stage(state, true)
    expect(state.firstOnes).toEqual({ a: false })
  })

  it('uma segunda resposta antes de avançar não muda nada', () => {
    const answered = answerItem(start([item('a')]), true)
    expect(answerItem(answered, false)).toBe(answered)
  })

  it('avançar sem ter respondido não muda nada', () => {
    const state = start([item('a')])
    expect(advance(state)).toBe(state)
  })

  it('lista os errados na ordem em que apareceram, uma vez cada', () => {
    let state = start([item('9'), item('b'), item('1')])
    state = stage(state, false)
    state = stage(state, true)
    state = stage(state, false)
    state = stage(state, false)
    expect(state.missed.map(({ id }) => id)).toEqual(['9', '1'])
  })

  it('não altera o estado anterior', () => {
    const state = Object.freeze({ ...start([item('a')]) })
    Object.freeze(state.queue)
    expect(() => stage(state, false)).not.toThrow()
    expect(state.queue).toHaveLength(1)
  })
})
