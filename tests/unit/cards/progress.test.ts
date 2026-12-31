import { describe, expect, it } from 'vitest'
import { progressBy } from '@/cards/progress'
import type { Card } from '@/cards/model'

const TODAY = '2026-12-29'
const card = (id: string, theme: string, topic = 'redes') => ({ id, theme, topic }) as Card
const record = (stage: number, dueDate: string, extra?: object) => ({
  stage,
  dueDate,
  lastDate: '2026-12-20',
  reviews: 1,
  misses: 0,
  ...extra,
})
const themes = (items: { name: string }[]) => items.map(({ name }: { name: string }) => name)

describe('progressBy', () => {
  it('traz os cartões para hoje, a próxima data e a taxa de acerto', () => {
    const cards = ['a', 'b', 'c', 'd'].map((id) => card(id, 'DNS'))
    const cardReviews = {
      a: record(1, TODAY, { reviews: 3, misses: 1 }),
      b: record(2, '2027-01-08'),
      c: record(2, '2027-01-04', { reviews: 4, misses: 1 }),
    }
    expect(progressBy('theme', cards, cardReviews, TODAY)).toMatchObject([
      { name: 'DNS', forToday: 1, dueDate: '2027-01-04', accuracy: 0.75 },
    ])
  })

  it('sem nenhuma resposta não há data nem taxa', () => {
    expect(progressBy('theme', [card('a', 'DNS')], {}, TODAY)).toEqual([
      { name: 'DNS', forToday: 0, dueDate: null, accuracy: null, newItems: 1, learning: 0, settling: 0, mastered: 0 },
    ])
  })

  it('separa em novos, aprendendo até 3 dias, firmando de 7 a 15 e dominados a partir de 30', () => {
    const cards = Array.from({ length: 7 }, (_, i) => card(`c${i}`, 'DNS'))
    const cardReviews = Object.fromEntries(
      [0, 1, 2, 3, 4, 5].map((stage) => [`c${stage}`, record(stage, '2027-02-01')]),
    )
    expect(progressBy('theme', cards, cardReviews, TODAY)).toMatchObject([
      { newItems: 1, learning: 2, settling: 2, mastered: 2 },
    ])
  })

  it('sugere primeiro o tema com mais vencidos e, no empate, o de menor acerto', () => {
    const cards = [card('a', 'IP'), card('b', 'DNS'), card('c', 'TCP'), card('d', 'TCP'), card('e', 'HTTP')]
    const cardReviews = {
      a: record(1, TODAY, { reviews: 4, misses: 1 }),
      b: record(1, TODAY, { reviews: 4, misses: 2 }),
      c: record(1, TODAY),
      d: record(1, TODAY),
      e: record(0, '2026-12-30', { misses: 1 }),
    }
    expect(themes(progressBy('theme', cards, cardReviews, TODAY))).toEqual(['TCP', 'DNS', 'IP', 'HTTP'])
  })

  it('também agrupa por assunto', () => {
    const cards = [card('a', 'IP'), card('b', 'Merge', 'git'), card('c', 'Rebase', 'git')]
    expect(progressBy('topic', cards, { b: record(1, TODAY) }, TODAY)).toMatchObject([
      { name: 'git', forToday: 1, newItems: 1 },
      { name: 'redes', forToday: 0, newItems: 1 },
    ])
  })
})
