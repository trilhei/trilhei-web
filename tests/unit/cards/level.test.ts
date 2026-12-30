import { describe, expect, it } from 'vitest'
import { currentLevel, priorityByLevel } from '@/cards/level'
import type { CardLevel } from '@/cards/model'
import type { CardReviews } from '@/cards/schedule'
import type { Card } from '@/cards/model'

const LEVELS = ['beginner', 'intermediate', 'advanced'] as const
const serie = (level: CardLevel, quantos: number, topic = 'redes') =>
  Array.from({ length: quantos }, (_, i) => ({ id: `${topic}-${level}-${i}`, topic, level })) as Card[]
const REDES = LEVELS.flatMap((level) => serie(level, 10))
// passo 0 quer dizer que a última revisão foi um erro
const answeredItems = (level: CardLevel, acertos: number, misses: number, topic = 'redes') =>
  Object.fromEntries(
    serie(level, acertos + misses, topic).map(({ id }, i) => [
      id,
      { stage: i < acertos ? 1 : 0, reviews: 1, misses: i < acertos ? 0 : 1 },
    ]),
  ) as CardReviews

describe('currentLevel', () => {
  it.each([
    ['sem respostas', {}, 'beginner'],
    ['4 certos ainda são poucos', answeredItems('beginner', 4, 0), 'beginner'],
    ['3 de 5 no básico: falta firmar', answeredItems('beginner', 3, 2), 'beginner'],
    ['4 de 5 no básico: avança', answeredItems('beginner', 4, 1), 'intermediate'],
    [
      'firme nos dois primeiros',
      { ...answeredItems('beginner', 5, 0), ...answeredItems('intermediate', 5, 0) },
      'advanced',
    ],
    ['firme em tudo', Object.assign({}, ...LEVELS.map((n) => answeredItems(n, 10, 0))), 'advanced'],
    [
      'voltou a errar o básico',
      { ...answeredItems('beginner', 5, 5), ...answeredItems('intermediate', 5, 0) },
      'beginner',
    ],
  ])('%s', (_, cardReviews, esperado) => {
    expect(currentLevel(REDES, cardReviews, {})).toBe(esperado)
  })

  it('um nível com 3 cartões exige os 3', () => {
    const cards = [...serie('beginner', 3), ...serie('intermediate', 6)]
    expect(currentLevel(cards, answeredItems('beginner', 2, 0), {})).toBe('beginner')
    expect(currentLevel(cards, answeredItems('beginner', 3, 0), {})).toBe('intermediate')
  })

  it('pula um nível sem cartões', () => {
    expect(currentLevel(serie('advanced', 5), {}, {})).toBe('advanced')
  })

  it('usa o nível trocado pela pessoa', () => {
    const levels = Object.fromEntries(serie('beginner', 10).map(({ id }) => [id, 'advanced' as const]))
    expect(currentLevel(REDES, {}, levels)).toBe('intermediate')
  })
})

describe('priorityByLevel', () => {
  const order = (cardReviews: CardReviews, cards = [...REDES, { id: 'x', topic: 'redes', level: null } as Card]) => {
    const priority = priorityByLevel(cards, cardReviews, {})
    return [...new Set(cards.toSorted((a, b) => priority(a) - priority(b)).map(({ level }) => level))]
  }

  it('traz o nível atual, depois os mais difíceis e, por fim, os mais fáceis', () => {
    expect(order({})).toEqual(['beginner', 'intermediate', 'advanced', null])
    expect(order(answeredItems('beginner', 5, 0))).toEqual(['intermediate', 'advanced', 'beginner', null])
  })

  it('mede cada assunto em separado', () => {
    const cards = [...REDES, ...LEVELS.flatMap((level) => serie(level, 5, 'docker'))]
    const priority = priorityByLevel(cards, answeredItems('beginner', 5, 0, 'docker'), {})
    const from = (topic: string, level: CardLevel) => priority({ id: 'y', topic, level } as Card)
    expect([from('docker', 'intermediate'), from('redes', 'beginner')]).toEqual([0, 0])
    expect(from('docker', 'beginner')).toBeGreaterThan(0)
  })
})
