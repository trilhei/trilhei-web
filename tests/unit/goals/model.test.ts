import { describe, expect, it } from 'vitest'
import { listError, readList } from '@/goals/stepList'
import { en } from '@/language/en'
import { pt } from '@/language/pt'
import { createGoal, stepsOf, endOfPeriod, normalizeGoal, normalizeGoals } from '@/goals/model'

const NOW_ISO = '2026-12-29T12:00:00.000Z'
const ids = () => {
  let n = 0
  return () => `id${++n}`
}
const base = { id: 'm', name: 'React', period: 'year', endDate: '2027-12-31', createdAt: NOW_ISO }

describe('endDate', () => {
  it.each([
    ['week', false, '2027-01-03'],
    ['month', false, '2026-12-31'],
    ['year', false, '2026-12-31'],
    ['week', true, '2027-01-10'],
    ['month', true, '2027-01-31'],
    ['year', true, '2027-12-31'],
  ] as const)('em 29/12/2026, %s (próximo: %s) termina em %s', (period, next, end) => {
    expect(endOfPeriod(period, next, '2026-12-29')).toBe(end)
  })

  it('a semana termina no próprio domingo, e fevereiro respeita o ano bissexto', () => {
    expect(endOfPeriod('week', false, '2027-01-03')).toBe('2027-01-03')
    expect(endOfPeriod('month', true, '2028-01-31')).toBe('2028-02-29')
  })
})

describe('readList', () => {
  const phrases = (text: string, alreadyThere = 0, texts = en) =>
    readList(text, alreadyThere).errors.map((error) => listError(error, texts))

  it('conta módulos e etapas, e ignora linhas vazias e marcadores', () => {
    const { modules, steps, errors } = readList(
      '# Basics\n- JSX\n* Props\n1. State\n\n  ## Hooks  \n2) useEffect\n• useMemo\n[ ] useRef\n',
    )
    expect(modules).toEqual([
      { name: 'Basics', steps: ['JSX', 'Props', 'State'] },
      { name: 'Hooks', steps: ['useEffect', 'useMemo', 'useRef'] },
    ])
    expect([steps, errors]).toEqual([6, []])
  })

  it('sem módulo, as etapas ficam em um de nome vazio. Uma lista vazia não tem módulo', () => {
    expect(readList('A\nB').modules).toEqual([{ name: '', steps: ['A', 'B'] }])
    expect(readList(' \n\n')).toEqual({ modules: [], steps: 0, errors: [] })
  })

  it('não confunde número no título com marcador', () => {
    expect(readList('3 ways to test\n2.5 update').modules[0].steps).toEqual(['3 ways to test', '2.5 update'])
  })

  it('aponta a linha longa demais e o excesso de etapas', () => {
    expect(phrases(`A\n${'x'.repeat(201)}`)).toEqual(['Line 2 is longer than 200 characters.'])
    expect(readList(`# ${'x'.repeat(201)}`).errors).toHaveLength(1)
    expect(phrases(Array(501).fill('A').join('\n'))).toEqual(['The list has 501 steps. The limit is 500.'])
    expect(readList(Array(500).fill('A').join('\n')).errors).toEqual([])
    expect(phrases('A\nB', 499)).toEqual(['The goal would have 501 steps. The limit is 500.'])
    expect(readList('A', 499).errors).toEqual([])
  })

  it('o erro guarda o código e os números, e a frase sai no idioma pedido', () => {
    const long = `A\n${'x'.repeat(201)}`
    expect(readList(long).errors).toEqual([{ code: 'lineTooLong', line: 2, limit: 200 }])
    expect(readList('A\nB', 499).errors).toEqual([{ code: 'goalTooLong', steps: 501, limit: 500 }])
    expect(phrases(long, 0, pt)).toEqual(['A linha 2 tem mais de 200 caracteres.'])
    expect(phrases(Array(501).fill('A').join('\n'), 0, pt)).toEqual(['A lista tem 501 etapas. O limite é 500.'])
    expect(phrases('A\nB', 499, pt)).toEqual(['A meta ficaria com 501 etapas. O limite é 500.'])
  })
})

describe('criarMeta e normalizarMeta', () => {
  it('cria a meta com ids, período e ritmo', () => {
    const goal = createGoal({
      name: ' React ',
      period: 'month',
      next: false,
      modules: readList('# A\nx\ny').modules,
      pace: { perDay: 1, days: [5, 1, 1] },
      today: '2026-12-29',
      now: NOW_ISO,
      makeId: ids(),
    })
    expect(goal).toEqual({
      id: 'id1',
      name: 'React',
      period: 'month',
      endDate: '2026-12-31',
      pace: { perDay: 1, days: [1, 5] },
      paused: false,
      createdAt: NOW_ISO,
      completedAt: null,
      lastDate: null,
      pathId: null,
      modules: [
        {
          id: 'id2',
          name: 'A',
          steps: [
            { id: 'id3', title: 'x', doneDate: null, conceptId: null },
            { id: 'id4', title: 'y', doneDate: null, conceptId: null },
          ],
        },
      ],
    })
  })

  it('campo inválido vira o padrão, e sem id ou nome a meta é descartada', () => {
    const goal = normalizeGoal({
      ...base,
      period: 'seculo',
      endDate: 'x',
      pace: { perDay: 9, days: [8] },
      paused: 'sim',
      modules: [null, { steps: [{ title: '' }, { title: 'ok', doneDate: 'ontem' }] }],
      lastDate: 3,
    })
    expect(goal).toMatchObject({
      period: 'month',
      endDate: '2026-12-31',
      pace: null,
      paused: false,
      lastDate: null,
      completedAt: null,
    })
    expect(stepsOf(goal!)).toEqual([{ id: expect.any(String), title: 'ok', doneDate: null, conceptId: null }])
    for (const bad of [null, [], {}, { ...base, id: '' }, { ...base, name: '  ' }])
      expect(normalizeGoal(bad)).toBeNull()
  })

  it('a meta de uma trilha guarda a trilha, e a etapa guarda o conceito', () => {
    const steps = [{ title: 'Memória', conceptId: 'so-memoria' }, 'Minha etapa']
    const goal = createGoal({
      name: 'Concurrency',
      period: 'month',
      next: false,
      pace: null,
      pathId: 'concorrencia',
      modules: [{ name: '', steps }],
      today: '2026-12-29',
      now: NOW_ISO,
      makeId: ids(),
    })
    expect(goal!.pathId).toBe('concorrencia')
    expect(stepsOf(goal!).map(({ title, conceptId }) => [title, conceptId])).toEqual([
      ['Memória', 'so-memoria'],
      ['Minha etapa', null],
    ])
  })

  it.each([undefined, 3, '', '  ', {}, ['a']])('trilha e conceito com o valor %j viram nulo, e o resto fica', (bad) => {
    const modules = [{ id: 'a', name: '', steps: [{ id: 'e', title: '1', conceptId: bad }] }]
    const goal = normalizeGoal({ ...base, pathId: bad, modules })
    expect(goal).toMatchObject({ name: 'React', pathId: null })
    expect(stepsOf(goal!)).toEqual([{ id: 'e', title: '1', doneDate: null, conceptId: null }])
  })

  it('um conceito que saiu do app é mantido', () => {
    const modules = [{ id: 'a', name: '', steps: [{ id: 'e', title: '1', conceptId: 'saiu' }] }]
    expect(stepsOf(normalizeGoal({ ...base, modules })!)[0].conceptId).toBe('saiu')
  })

  it('ritmo sem nenhum dia é o mesmo que sem ritmo', () => {
    expect(normalizeGoal({ ...base, pace: { perDay: 1, days: [] } })!.pace).toBeNull()
  })

  it('uma meta repetida entra uma vez só, e cada etapa com id repetido ganha um id novo, sem se perder', () => {
    const modules = [
      {
        id: 'a',
        name: '',
        steps: [
          { id: 'e', title: '1' },
          { id: 'e', title: '2' },
        ],
      },
    ]
    const goals = normalizeGoals([{ ...base, modules }, base, { ...base, id: 'n', modules }])
    expect(goals.map(({ id }) => id)).toEqual(['m', 'n'])
    const all = goals.flatMap(stepsOf).map(({ id }) => id)
    expect([all.length, new Set(all).size]).toEqual([4, 4])
    expect(normalizeGoals('x')).toEqual([])
  })
})
