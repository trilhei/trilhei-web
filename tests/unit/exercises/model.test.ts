import { describe, expect, it } from 'vitest'
import { buildExercises, isRight, normalizeExercise, usesPieces } from '@/exercises/model'
import { like } from '../../helpers/like'
import type { Exercise } from '@/exercises/model'

const raw = {
  id: 'fill-docker-port',
  topic: 'docker',
  situation: 'Abra o nginx na porta 8080.',
  before: 'docker run -d ',
  after: ' nginx',
  pieces: ['-p', '8080:80'],
  wrongPieces: ['-v', '80:8080', '--name'],
  accepted: ['--publish 8080:80'],
  terminal: true,
  explanation: '`-p` liga uma porta do computador a uma do contêiner.',
  source: { title: 'docker run', url: 'https://docs.docker.com/reference/cli/docker/container/run/' },
}
const exercise = normalizeExercise(raw)!
const answering = (pieces: string[], extra?: object) => normalizeExercise({ ...raw, pieces, accepted: [], ...extra })!
const review = (stage: number, dueDate = '2026-12-30') => ({
  stage,
  dueDate,
  lastDate: '2026-12-20',
  reviews: 1,
  misses: 0,
})

describe('exercício', () => {
  it('mantém os espaços em volta da parte que falta', () => {
    expect(exercise).toEqual({ ...raw, ignoreCase: false })
  })

  it.each([
    ['sem situação', { situation: ' ' }],
    ['sem a parte que falta', { pieces: [] }],
    ['com quatro peças certas', { pieces: ['a', 'b', 'c', 'd'] }],
    ['com duas peças erradas', { wrongPieces: ['-v', '--name'] }],
    ['com uma peça errada igual a uma certa', { wrongPieces: ['-p', '80:8080', '--name'] }],
    ['com peças erradas repetidas', { wrongPieces: ['-v', '-v', '--name'] }],
    ['sem explicação', { explanation: '' }],
    ['com fonte sem https', { source: { title: 'x', url: 'http://docs.docker.com' } }],
    ['com id fora do padrão', { id: 'docker-port' }],
  ])('LACUNA-04.1: recusa um exercício %s', (_case, extra) => {
    expect(normalizeExercise({ ...raw, ...extra })).toBeNull()
  })
})

describe('LACUNA-02: comparar a resposta', () => {
  it.each([
    ['igual', '-p 8080:80'],
    ['com espaços sobrando', '  -p   8080:80 '],
    ['outra forma aceita', '--publish 8080:80'],
    ['com travessão no lugar dos dois hifens', '—publish 8080:80'],
  ])('%s conta como certa', (_case, typed) => expect(isRight(exercise, typed)).toBe(true))

  it.each(['-p 80:8080', '8080:80 -p', '-p', ''])('"%s" conta como diferente', (typed) =>
    expect(isRight(exercise, typed)).toBe(false),
  )

  it('aspas curvas contam como retas', () => {
    expect(isRight(answering(["'a'", '"b"']), '‘a’ “b”')).toBe(true)
  })

  it('maiúscula e minúscula são diferentes, a não ser onde a linguagem não as separa', () => {
    expect(isRight(answering(['-c']), '-C')).toBe(false)
    expect(isRight(answering(['GROUP BY'], { ignoreCase: true }), 'group by')).toBe(true)
  })
})

describe('LACUNA-01 e LACUNA-02: peças ou digitação', () => {
  it.each([
    [undefined, true],
    [review(0), true],
    [review(1), true],
    [review(2), false],
    [review(5), false],
  ])('%o usa peças: %s', (record, expected) => expect(usesPieces(record)).toBe(expected))
})

describe('montar a sessão', () => {
  const list = (ids: string[]) => ids.map((id) => like<Exercise>({ ...exercise, id }))
  const build = (ids: string[], cardReviews = {}) =>
    buildExercises({ exercises: list(ids), cardReviews, today: '2026-12-30', draw: () => 0.5 })

  it('traz até 10, com os vencidos antes dos novos e os de treino no fim', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `e${i}`)
    const items = build(ids, { e11: review(3), e10: review(1), e0: review(1, '2027-01-05') })
    expect(items).toHaveLength(10)
    expect(new Set(items.slice(0, 2).map(({ card }) => card.id))).toEqual(new Set(['e10', 'e11']))
    expect(items.map(({ card }) => card.id)).not.toContain('e0')
  })

  it('marca o treino e a forma de cada um', () => {
    const items = build(['a', 'b', 'c'], { a: review(2), c: review(1, '2027-01-05') })
    expect(items.map(({ card, practice, withPieces }) => [card.id, practice, withPieces])).toEqual([
      ['a', false, false],
      ['b', false, true],
      ['c', true, true],
    ])
  })

  it('LACUNA-01.2: sorteia as peças certas junto das três erradas', () => {
    const [item] = build(['a'])
    expect(item!.options).not.toEqual([...raw.pieces, ...raw.wrongPieces])
    expect(item!.options.toSorted()).toEqual([...raw.pieces, ...raw.wrongPieces].toSorted())
  })
})
