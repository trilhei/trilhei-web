import { describe, expect, it } from 'vitest'
import { currentLevel, priorityByLevel } from '@/cards/level'

const LEVELS = ['iniciante', 'intermediario', 'avancado']
const serie = (nivel, quantos, assunto = 'redes') =>
  Array.from({ length: quantos }, (_, i) => ({ id: `${assunto}-${nivel}-${i}`, assunto, nivel }))
const REDES = LEVELS.flatMap((nivel) => serie(nivel, 10))
// passo 0 quer dizer que a última revisão foi um erro
const answeredItems = (nivel, acertos, erros, assunto = 'redes') =>
  Object.fromEntries(
    serie(nivel, acertos + erros, assunto).map(({ id }, i) => [
      id,
      { passo: i < acertos ? 1 : 0, vezes: 1, erros: i < acertos ? 0 : 1 },
    ]),
  )

describe('currentLevel', () => {
  it.each([
    ['sem respostas', {}, 'iniciante'],
    ['4 certos ainda são poucos', answeredItems('iniciante', 4, 0), 'iniciante'],
    ['3 de 5 no básico: falta firmar', answeredItems('iniciante', 3, 2), 'iniciante'],
    ['4 de 5 no básico: avança', answeredItems('iniciante', 4, 1), 'intermediario'],
    [
      'firme nos dois primeiros',
      { ...answeredItems('iniciante', 5, 0), ...answeredItems('intermediario', 5, 0) },
      'avancado',
    ],
    ['firme em tudo', Object.assign({}, ...LEVELS.map((n) => answeredItems(n, 10, 0))), 'avancado'],
    [
      'voltou a errar o básico',
      { ...answeredItems('iniciante', 5, 5), ...answeredItems('intermediario', 5, 0) },
      'iniciante',
    ],
  ])('%s', (_, revisoes, esperado) => {
    expect(currentLevel(REDES, revisoes, {})).toBe(esperado)
  })

  it('um nível com 3 cartões exige os 3', () => {
    const cartoes = [...serie('iniciante', 3), ...serie('intermediario', 6)]
    expect(currentLevel(cartoes, answeredItems('iniciante', 2, 0), {})).toBe('iniciante')
    expect(currentLevel(cartoes, answeredItems('iniciante', 3, 0), {})).toBe('intermediario')
  })

  it('pula um nível sem cartões', () => {
    expect(currentLevel(serie('avancado', 5), {}, {})).toBe('avancado')
  })

  it('usa o nível trocado pela pessoa', () => {
    const niveis = Object.fromEntries(serie('iniciante', 10).map(({ id }) => [id, 'avancado']))
    expect(currentLevel(REDES, {}, niveis)).toBe('intermediario')
  })
})

describe('priorityByLevel', () => {
  const order = (revisoes, cartoes = [...REDES, { id: 'x', assunto: 'redes', nivel: null }]) => {
    const priority = priorityByLevel(cartoes, revisoes, {})
    return [...new Set(cartoes.toSorted((a, b) => priority(a) - priority(b)).map(({ nivel }) => nivel))]
  }

  it('traz o nível atual, depois os mais difíceis e, por fim, os mais fáceis', () => {
    expect(order({})).toEqual(['iniciante', 'intermediario', 'avancado', null])
    expect(order(answeredItems('iniciante', 5, 0))).toEqual(['intermediario', 'avancado', 'iniciante', null])
  })

  it('mede cada assunto em separado', () => {
    const cartoes = [...REDES, ...LEVELS.flatMap((nivel) => serie(nivel, 5, 'docker'))]
    const priority = priorityByLevel(cartoes, answeredItems('iniciante', 5, 0, 'docker'), {})
    const from = (assunto, nivel) => priority({ id: 'y', assunto, nivel })
    expect([from('docker', 'intermediario'), from('redes', 'iniciante')]).toEqual([0, 0])
    expect(from('docker', 'iniciante')).toBeGreaterThan(0)
  })
})
