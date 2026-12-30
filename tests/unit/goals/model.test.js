import { describe, expect, it } from 'vitest'
import { readList } from '@/goals/stepList'
import { createGoal, stepsOf, fimDoPeriodo, normalizeGoal, normalizeGoals } from '@/goals/model'

const AGORA = '2026-12-29T12:00:00.000Z'
const ids = () => {
  let n = 0
  return () => `id${++n}`
}
const base = { id: 'm', nome: 'React', periodo: 'ano', fimDoPeriodo: '2027-12-31', criadaEm: AGORA }

describe('fimDoPeriodo', () => {
  it.each([
    ['semana', false, '2027-01-03'],
    ['mes', false, '2026-12-31'],
    ['ano', false, '2026-12-31'],
    ['semana', true, '2027-01-10'],
    ['mes', true, '2027-01-31'],
    ['ano', true, '2027-12-31'],
  ])('em 29/12/2026, %s (próximo: %s) termina em %s', (periodo, next, end) => {
    expect(fimDoPeriodo(periodo, next, '2026-12-29')).toBe(end)
  })

  it('a semana termina no próprio domingo, e fevereiro respeita o ano bissexto', () => {
    expect(fimDoPeriodo('semana', false, '2027-01-03')).toBe('2027-01-03')
    expect(fimDoPeriodo('mes', true, '2028-01-31')).toBe('2028-02-29')
  })
})

describe('readList', () => {
  it('conta módulos e etapas, e ignora linhas vazias e marcadores', () => {
    const { modulos, etapas, erros } = readList(
      '# Basics\n- JSX\n* Props\n1. State\n\n  ## Hooks  \n2) useEffect\n• useMemo\n[ ] useRef\n',
    )
    expect(modulos).toEqual([
      { nome: 'Basics', etapas: ['JSX', 'Props', 'State'] },
      { nome: 'Hooks', etapas: ['useEffect', 'useMemo', 'useRef'] },
    ])
    expect([etapas, erros]).toEqual([6, []])
  })

  it('sem módulo, as etapas ficam em um de nome vazio. Uma lista vazia não tem módulo', () => {
    expect(readList('A\nB').modulos).toEqual([{ nome: '', etapas: ['A', 'B'] }])
    expect(readList(' \n\n')).toEqual({ modulos: [], etapas: 0, erros: [] })
  })

  it('não confunde número no título com marcador', () => {
    expect(readList('3 ways to test\n2.5 update').modulos[0].etapas).toEqual(['3 ways to test', '2.5 update'])
  })

  it('aponta a linha longa demais e o excesso de etapas', () => {
    expect(readList(`A\n${'x'.repeat(201)}`).erros).toEqual(['Line 2 is longer than 200 characters.'])
    expect(readList(`# ${'x'.repeat(201)}`).erros).toHaveLength(1)
    expect(readList(Array(501).fill('A').join('\n')).erros).toEqual(['The list has 501 steps. The limit is 500.'])
    expect(readList(Array(500).fill('A').join('\n')).erros).toEqual([])
    expect(readList('A\nB', 499).erros).toEqual(['The goal would have 501 steps. The limit is 500.'])
    expect(readList('A', 499).erros).toEqual([])
  })
})

describe('criarMeta e normalizarMeta', () => {
  it('cria a meta com ids, período e ritmo', () => {
    const goal = createGoal({
      nome: ' React ',
      periodo: 'mes',
      next: false,
      modulos: readList('# A\nx\ny').modulos,
      ritmo: { porDia: 1, dias: [5, 1, 1] },
      today: '2026-12-29',
      now: AGORA,
      makeId: ids(),
    })
    expect(goal).toEqual({
      id: 'id1',
      nome: 'React',
      periodo: 'mes',
      fimDoPeriodo: '2026-12-31',
      ritmo: { porDia: 1, dias: [1, 5] },
      pausada: false,
      criadaEm: AGORA,
      concluidaEm: null,
      ultimoDia: null,
      trilhaId: null,
      modulos: [
        {
          id: 'id2',
          nome: 'A',
          etapas: [
            { id: 'id3', titulo: 'x', feitaEm: null, conceitoId: null },
            { id: 'id4', titulo: 'y', feitaEm: null, conceitoId: null },
          ],
        },
      ],
    })
  })

  it('campo inválido vira o padrão, e sem id ou nome a meta é descartada', () => {
    const goal = normalizeGoal({
      ...base,
      periodo: 'seculo',
      fimDoPeriodo: 'x',
      ritmo: { porDia: 9, dias: [8] },
      pausada: 'sim',
      modulos: [null, { etapas: [{ titulo: '' }, { titulo: 'ok', feitaEm: 'ontem' }] }],
      ultimoDia: 3,
    })
    expect(goal).toMatchObject({
      periodo: 'mes',
      fimDoPeriodo: '2026-12-31',
      ritmo: null,
      pausada: false,
      ultimoDia: null,
      concluidaEm: null,
    })
    expect(stepsOf(goal)).toEqual([{ id: expect.any(String), titulo: 'ok', feitaEm: null, conceitoId: null }])
    for (const ruim of [null, [], {}, { ...base, id: '' }, { ...base, nome: '  ' }])
      expect(normalizeGoal(ruim)).toBeNull()
  })

  it('a meta de uma trilha guarda a trilha, e a etapa guarda o conceito', () => {
    const etapas = [{ titulo: 'Memória', conceitoId: 'so-memoria' }, 'Minha etapa']
    const goal = createGoal({
      nome: 'Concurrency',
      periodo: 'mes',
      next: false,
      ritmo: null,
      trilhaId: 'concorrencia',
      modulos: [{ nome: '', etapas }],
      today: '2026-12-29',
      now: AGORA,
      makeId: ids(),
    })
    expect(goal.trilhaId).toBe('concorrencia')
    expect(stepsOf(goal).map(({ titulo, conceitoId }) => [titulo, conceitoId])).toEqual([
      ['Memória', 'so-memoria'],
      ['Minha etapa', null],
    ])
  })

  it.each([undefined, 3, '', '  ', {}, ['a']])(
    'trilha e conceito com o valor %j viram nulo, e o resto fica',
    (ruim) => {
      const modulos = [{ id: 'a', nome: '', etapas: [{ id: 'e', titulo: '1', conceitoId: ruim }] }]
      const goal = normalizeGoal({ ...base, trilhaId: ruim, modulos })
      expect(goal).toMatchObject({ nome: 'React', trilhaId: null })
      expect(stepsOf(goal)).toEqual([{ id: 'e', titulo: '1', feitaEm: null, conceitoId: null }])
    },
  )

  it('um conceito que saiu do app é mantido', () => {
    const modulos = [{ id: 'a', nome: '', etapas: [{ id: 'e', titulo: '1', conceitoId: 'saiu' }] }]
    expect(stepsOf(normalizeGoal({ ...base, modulos }))[0].conceitoId).toBe('saiu')
  })

  it('ritmo sem nenhum dia é o mesmo que sem ritmo', () => {
    expect(normalizeGoal({ ...base, ritmo: { porDia: 1, dias: [] } }).ritmo).toBeNull()
  })

  it('uma meta repetida entra uma vez só, e cada etapa com id repetido ganha um id novo, sem se perder', () => {
    const modulos = [
      {
        id: 'a',
        nome: '',
        etapas: [
          { id: 'e', titulo: '1' },
          { id: 'e', titulo: '2' },
        ],
      },
    ]
    const metas = normalizeGoals([{ ...base, modulos }, base, { ...base, id: 'n', modulos }])
    expect(metas.map(({ id }) => id)).toEqual(['m', 'n'])
    const todas = metas.flatMap(stepsOf).map(({ id }) => id)
    expect([todas.length, new Set(todas).size]).toEqual([4, 4])
    expect(normalizeGoals('x')).toEqual([])
  })
})
