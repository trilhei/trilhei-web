import { describe, expect, it } from 'vitest'
import { dailyCards, filterCards, buildSession } from '@/cards/session'
import type { Card } from '@/cards/model'
import { like } from '../../helpers/like'

const TODAY = '2026-12-29'
const openCard = (id: string, extra?: object) =>
  like<Card>({
    id,
    topic: 'git',
    theme: 'Merge',
    level: 'beginner',
    type: 'open',
    options: [],
    ...extra,
  })
const closedCard = (id: string, extra?: object) =>
  ({
    ...openCard(id, extra),
    type: 'options',
    options: [0, 1, 2, 3].map((n) => ({
      text: `${id}${n}`,
      correct: n === 0,
      reason: 'm',
      statement: n < 2 ? `Afirmo ${n}.` : '',
    })),
  }) as Card
const withoutStatements = (id: string) => {
  const card = closedCard(id)
  return { ...card, options: card.options.map((option) => ({ ...option, statement: '' })) }
}
const list = (n: number, create = closedCard) => Array.from({ length: n }, (_, i) => create(`c${i}`))
const EVERYTHING = { topic: null, theme: null, level: null, hidden: [], levels: {} }
const ids = (cards: Card[]) => cards.map(({ id }: { id: string }) => id)
const build = (extra?: object) =>
  buildSession({
    cardReviews: {},
    format: 'flashcards',
    count: 0,
    today: TODAY,
    draw: Math.random,
    ...extra,
  } as Parameters<typeof buildSession>[0])
const record = (dueDate: string) => ({ stage: 1, dueDate, lastDate: '2026-12-01', reviews: 1, misses: 0 })

describe('filterCards', () => {
  const cards = [
    openCard('a'),
    openCard('b', { theme: 'Rebase', level: 'advanced' }),
    openCard('c', { topic: 'redes', level: 'advanced' }),
    openCard('d', { topic: 'redes', level: null }),
  ]

  it.each([
    [{}, ['a', 'b', 'c', 'd']],
    [{ topic: 'git' }, ['a', 'b']],
    [{ topic: 'git', theme: 'Rebase' }, ['b']],
    [{ level: 'advanced' }, ['b', 'c']],
    [{ topic: 'redes', level: 'advanced' }, ['c']],
    [{ hidden: ['git'] }, ['c', 'd']],
  ])('com %j traz %j', (choice, expected) => {
    expect(ids(filterCards(cards, like({ ...EVERYTHING, ...choice })))).toEqual(expected)
  })

  it('o nível trocado pela pessoa vale mais que o do arquivo', () => {
    const levels = { a: 'advanced', b: 'beginner' }
    expect(ids(filterCards(cards, { ...EVERYTHING, level: 'advanced', levels: like(levels) }))).toEqual(['a', 'c'])
  })
})

describe('dailyCards', () => {
  it('traz só os vencidos de assuntos à vista, e ignora o progresso de cartão que não existe mais', () => {
    const cards = [openCard('a'), openCard('b'), openCard('c'), openCard('d', { topic: 'redes' }), openCard('e')]
    const cardReviews = {
      a: record(TODAY),
      b: record('2026-12-01'),
      c: record('2026-12-30'),
      d: record(TODAY),
      deletedTask: record(TODAY),
    }
    expect(ids(dailyCards(cards, { cardReviews, hidden: ['redes'], today: TODAY }))).toEqual(['a', 'b'])
  })
})

describe('buildSession', () => {
  it('traz os vencidos, depois os novos e depois os de treino', () => {
    const cardReviews = { c0: record('2027-02-01'), c1: record(TODAY), c2: record('2026-12-02') }
    const { items } = build({ cards: list(5), cardReviews })
    const order = items.map(({ card }) => card.id)
    expect(order.slice(0, 2).sort()).toEqual(['c1', 'c2'])
    expect(order.slice(2, 4).sort()).toEqual(['c3', 'c4'])
    expect(order[4]).toBe('c0')
    expect(items.map(({ practice }) => practice)).toEqual([false, false, false, false, true])
  })

  it('respeita a quantidade, e 9 cartões com quantidade 10 dão 9', () => {
    expect(build({ cards: list(30), count: 10 }).items).toHaveLength(10)
    expect(build({ cards: list(9), count: 10 }).items).toHaveLength(9)
    expect(build({ cards: list(30), count: 0 }).items).toHaveLength(30)
  })

  it('sorteia a ordem dentro do grupo sem mudar a lista recebida', () => {
    const cards = list(20)
    const copy = [...cards]
    const orders = new Set(Array.from({ length: 20 }, () => ids(build({ cards }).items.map((i) => i.card)).join()))
    expect(orders.size).toBeGreaterThan(1)
    expect(cards).toEqual(copy)
  })

  it.each([10, 11, 13, 20, 30])('verdadeiro ou falso com %i cartões tem de 40%% a 60%% de verdadeiras', (n) => {
    const parts = Array.from({ length: 200 }, () => {
      const { items } = build({ cards: list(n), format: 'true-false' })
      return items.filter(({ card, shown }) => card.options[shown!].correct).length / n
    })
    expect(Math.min(...parts)).toBeGreaterThanOrEqual(0.4)
    expect(Math.max(...parts)).toBeLessThanOrEqual(0.6)
  })

  it('com menos de 10 cartões, a parte de verdadeiras varia livremente', () => {
    const counts = new Set(
      Array.from({ length: 300 }, () => {
        const { items } = build({ cards: list(3), format: 'true-false' })
        return items.filter(({ card, shown }) => card.options[shown!].correct).length
      }),
    )
    expect([...counts].sort()).toEqual([0, 1, 2, 3])
  })

  it('verdadeiro ou falso só mostra as alternativas que têm uma afirmação escrita', () => {
    const seen = new Set(
      Array.from({ length: 200 }, () =>
        build({ cards: list(10), format: 'true-false' }).items.map((i) => i.shown),
      ).flat(),
    )
    expect([...seen].sort()).toEqual([0, 1])
  })

  it('em múltipla escolha, a certa aparece nas quatro posições', () => {
    const positions = new Set(
      Array.from({ length: 200 }, () => build({ cards: list(1), format: 'multiple-choice' }).items[0].order.indexOf(0)),
    )
    expect([...positions].sort()).toEqual([0, 1, 2, 3])
  })

  it.each(['multiple-choice', 'true-false'])('perguntas abertas ficam fora de %s, e a sessão diz quantas', (format) => {
    const cards = [closedCard('x'), openCard('y'), openCard('z')]
    const { items, leftOut } = build({ cards, format })
    expect(items.map(({ card }) => card.id)).toEqual(['x'])
    expect(leftOut).toBe(2)
    expect(build({ cards }).leftOut).toBe(0)
  })

  it('sem uma afirmação verdadeira e uma falsa, o cartão fica fora só de verdadeiro ou falso', () => {
    const onlyTrue = closedCard('z')
    onlyTrue.options[1].statement = ''
    const cards = [closedCard('x'), withoutStatements('y'), onlyTrue]
    const { items, leftOut } = build({ cards, format: 'true-false' })
    expect(items.map(({ card }) => card.id)).toEqual(['x'])
    expect(leftOut).toBe(2)
    expect(build({ cards, format: 'multiple-choice' }).items).toHaveLength(3)
  })
})

describe('prioridade na sessão', () => {
  it('os vencidos vêm antes, e os novos e os de treino seguem a prioridade', () => {
    const cards = list(6)
    const cardReviews = { c0: record('2027-02-01'), c1: record('2027-02-01'), c5: record(TODAY) }
    const priority = ({ id }: { id: string }) => ({ c0: 2, c1: 0, c2: 1, c3: 0, c4: 2, c5: 3 })[id]
    const { items } = build({ cards, cardReviews, priority })
    expect(items.map(({ card }) => card.id)).toEqual(['c5', 'c3', 'c2', 'c4', 'c1', 'c0'])
  })
})
