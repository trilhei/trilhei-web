import { describe, expect, it } from 'vitest'
import { progressBy } from '@/cards/progress'

const TODAY = '2026-12-29'
const cartao = (id, tema, assunto = 'redes') => ({ id, tema, assunto })
const record = (passo, proxima, extra) => ({ passo, proxima, ultima: '2026-12-20', vezes: 1, erros: 0, ...extra })
const temas = (items) => items.map(({ nome }) => nome)

describe('progressBy', () => {
  it('traz os cartões para hoje, a próxima data e a taxa de acerto', () => {
    const cartoes = ['a', 'b', 'c', 'd'].map((id) => cartao(id, 'DNS'))
    const revisoes = {
      a: record(1, TODAY, { vezes: 3, erros: 1 }),
      b: record(2, '2027-01-08'),
      c: record(2, '2027-01-04', { vezes: 4, erros: 1 }),
    }
    expect(progressBy('tema', cartoes, revisoes, TODAY)).toMatchObject([
      { nome: 'DNS', forToday: 1, proxima: '2027-01-04', accuracy: 0.75 },
    ])
  })

  it('sem nenhuma resposta não há data nem taxa', () => {
    expect(progressBy('tema', [cartao('a', 'DNS')], {}, TODAY)).toEqual([
      { nome: 'DNS', forToday: 0, proxima: null, accuracy: null, newItems: 1, learning: 0, settling: 0, mastered: 0 },
    ])
  })

  it('separa em novos, aprendendo até 3 dias, firmando de 7 a 15 e dominados a partir de 30', () => {
    const cartoes = Array.from({ length: 7 }, (_, i) => cartao(`c${i}`, 'DNS'))
    const revisoes = Object.fromEntries([0, 1, 2, 3, 4, 5].map((passo) => [`c${passo}`, record(passo, '2027-02-01')]))
    expect(progressBy('tema', cartoes, revisoes, TODAY)).toMatchObject([
      { newItems: 1, learning: 2, settling: 2, mastered: 2 },
    ])
  })

  it('sugere primeiro o tema com mais vencidos e, no empate, o de menor acerto', () => {
    const cartoes = [cartao('a', 'IP'), cartao('b', 'DNS'), cartao('c', 'TCP'), cartao('d', 'TCP'), cartao('e', 'HTTP')]
    const revisoes = {
      a: record(1, TODAY, { vezes: 4, erros: 1 }),
      b: record(1, TODAY, { vezes: 4, erros: 2 }),
      c: record(1, TODAY),
      d: record(1, TODAY),
      e: record(0, '2026-12-30', { erros: 1 }),
    }
    expect(temas(progressBy('tema', cartoes, revisoes, TODAY))).toEqual(['TCP', 'DNS', 'IP', 'HTTP'])
  })

  it('também agrupa por assunto', () => {
    const cartoes = [cartao('a', 'IP'), cartao('b', 'Merge', 'git'), cartao('c', 'Rebase', 'git')]
    expect(progressBy('assunto', cartoes, { b: record(1, TODAY) }, TODAY)).toMatchObject([
      { nome: 'git', forToday: 1, newItems: 1 },
      { nome: 'redes', forToday: 0, newItems: 1 },
    ])
  })
})
