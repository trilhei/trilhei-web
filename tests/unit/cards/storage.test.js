import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_PREFERENCES,
  addAnswers,
  addReviews,
  loadCards,
  loadPreferences,
  loadAnswers,
  loadReviews,
  mergePreferences,
  normalizePreferences,
  normalizeReviews,
  recordAnswer,
  recordTimeOut,
  saveCards,
  savePreferences,
} from '@/cards/storage'

const TODAY = '2026-12-29'
const record = (extra) => ({ passo: 1, proxima: '2027-01-01', ultima: TODAY, vezes: 1, erros: 0, ...extra })
const AGORA = Date.parse('2026-12-29T15:00:00.000Z')
const certo = { certo: true, formato: 'flashcards', today: TODAY, now: AGORA, ms: 4000 }
const read = (key) => JSON.parse(localStorage.getItem(key))
const cheio = () => ({
  getItem: () => null,
  setItem: () => {
    throw new Error('QuotaExceeded')
  },
})

beforeEach(() => localStorage.clear())

describe('revisões', () => {
  it('sem nada salvo, abre vazio', () => {
    expect(loadReviews(localStorage)).toEqual({})
  })

  it('registrar grava a resposta e mantém as outras, inclusive as de outra aba', () => {
    expect(recordAnswer(localStorage, 'a', certo)).toBe(true)
    localStorage.setItem('revisoes', JSON.stringify({ ...read('revisoes'), other: record() }))
    recordAnswer(localStorage, 'b', certo)
    expect(Object.keys(read('revisoes')).sort()).toEqual(['a', 'b', 'other'])
    expect(read('revisoes').a).toEqual(record())
  })

  it('texto corrompido abre vazio, guarda o original e não toca nas tarefas', () => {
    localStorage.setItem('tasks', '[{"id":"t"}]')
    localStorage.setItem('revisoes', '{quebrado')
    expect(loadReviews(localStorage)).toEqual({})
    expect(localStorage.getItem('revisoes_backup')).toBe('{quebrado')
    expect(localStorage.getItem('tasks')).toBe('[{"id":"t"}]')
  })

  it('descarta só os registros inválidos', () => {
    const bom = record()
    expect(
      normalizeReviews({
        bom,
        passo: record({ passo: 9 }),
        day: record({ proxima: 'ontem' }),
        nulo: null,
        vezes: record({ vezes: -1 }),
      }),
    ).toEqual({ bom })
    expect(normalizeReviews([1])).toEqual({})
  })

  it('com o armazenamento cheio, devolve falso', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(recordAnswer(cheio(), 'a', certo)).toBe(false)
    vi.restoreAllMocks()
  })

  it('o tempo esgotado adia o vencido para amanhã, sem somar erro, e mantém os outros', () => {
    const vencido = record({ passo: 4, proxima: TODAY, ultima: '2026-11-29' })
    localStorage.setItem('revisoes', JSON.stringify({ a: vencido, b: record() }))
    expect(recordTimeOut(localStorage, 'a', TODAY)).toBe(true)
    expect(read('revisoes')).toEqual({ a: { ...vencido, proxima: '2026-12-30', ultima: TODAY }, b: record() })
  })

  it('o tempo esgotado em cartão novo ou de treino não grava nada', () => {
    localStorage.setItem('revisoes', JSON.stringify({ practice: record() }))
    const write = vi.spyOn(Storage.prototype, 'setItem')
    expect(recordTimeOut(localStorage, 'new', TODAY)).toBe(true)
    expect(recordTimeOut(localStorage, 'practice', TODAY)).toBe(true)
    expect(write).not.toHaveBeenCalled()
    vi.restoreAllMocks()
  })

  it('sem espaço, o tempo esgotado devolve falso', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const texto = JSON.stringify({ a: record({ proxima: TODAY, ultima: '2026-12-26' }) })
    expect(recordTimeOut({ ...cheio(), getItem: () => texto }, 'a', TODAY)).toBe(false)
    vi.restoreAllMocks()
  })

  it('ao juntar, vale a revisão mais recente de cada cartão', () => {
    localStorage.setItem(
      'revisoes',
      JSON.stringify({ a: record({ ultima: '2026-12-20' }), b: record({ ultima: '2026-12-28' }) }),
    )
    const newItems = {
      a: record({ ultima: '2026-12-25', passo: 3 }),
      b: record({ ultima: '2026-12-01', passo: 3 }),
      c: record(),
    }
    expect(addReviews(localStorage, newItems)).toBe(true)
    expect(read('revisoes')).toMatchObject({ a: { passo: 3 }, b: { passo: 1 }, c: { passo: 1 } })
  })
})

describe('histórico de respostas', () => {
  const resposta = (extra) => ({
    cartao: 'a',
    em: '2026-12-29T15:00:00.000Z',
    certo: true,
    formato: 'flashcards',
    dias: null,
    ms: 4000,
    ...extra,
  })

  it('cada resposta que muda a data entra no histórico, com os dias desde a anterior', () => {
    localStorage.setItem('revisoes', JSON.stringify({ b: record({ proxima: TODAY, ultima: '2026-12-22' }) }))
    recordAnswer(localStorage, 'a', certo)
    recordAnswer(localStorage, 'b', { ...certo, certo: false })
    expect(read('respostas')).toEqual([resposta(), resposta({ cartao: 'b', certo: false, dias: 7 })])
  })

  it('treino e tempo esgotado ficam de fora', () => {
    localStorage.setItem('revisoes', JSON.stringify({ practice: record(), vencido: record({ proxima: TODAY }) }))
    recordAnswer(localStorage, 'practice', certo)
    recordTimeOut(localStorage, 'due', TODAY)
    recordTimeOut(localStorage, 'new', TODAY)
    expect(read('respostas')).toBeNull()
  })

  it('mantém o que outra aba gravou e descarta o que passou de 12 meses', () => {
    const velha = resposta({ cartao: 'velha', em: '2025-12-28T15:00:00.000Z' })
    const outraAba = resposta({ cartao: 'outra', em: '2026-01-29T15:00:00.000Z' })
    localStorage.setItem('respostas', JSON.stringify([velha, outraAba]))
    recordAnswer(localStorage, 'a', certo)
    expect(read('respostas')).toEqual([outraAba, resposta()])
  })

  it('texto corrompido abre vazio, e as tarefas e as datas continuam', () => {
    localStorage.setItem('tasks', '[{"id":"t"}]')
    localStorage.setItem('revisoes', JSON.stringify({ b: record() }))
    localStorage.setItem('respostas', '{quebrado')
    expect(loadAnswers(localStorage)).toEqual([])
    recordAnswer(localStorage, 'a', certo)
    expect(read('respostas')).toEqual([resposta()])
    expect(Object.keys(read('revisoes'))).toEqual(['b', 'a'])
    expect(localStorage.getItem('tasks')).toBe('[{"id":"t"}]')
  })

  it.each([
    ['respostas', true, ['revisoes']],
    ['revisoes', false, []],
  ])('sem espaço para %s, salva o que dá na ordem certa', (cheia, salvou, chaves) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (key, value) {
      if (key === cheia) throw new Error('QuotaExceeded')
      return original.call(this, key, value)
    })
    expect(recordAnswer(localStorage, 'a', certo)).toBe(salvou)
    expect(Object.keys(localStorage)).toEqual(chaves)
    vi.restoreAllMocks()
  })

  it('acrescentar as mesmas respostas outra vez não muda nada', () => {
    const list = [resposta(), resposta({ cartao: 'b' })]
    expect(addAnswers(localStorage, list, AGORA)).toBe(true)
    expect(addAnswers(localStorage, list, AGORA)).toBe(true)
    expect(read('respostas')).toEqual(list)
  })
})

describe('preferências', () => {
  it('na primeira vez, sugere tudo, em flashcards, com 10 cartões', () => {
    expect(loadPreferences(localStorage)).toEqual({
      nivel: null,
      formato: 'flashcards',
      quantidade: 10,
      tempo: false,
      escondidos: [],
      niveis: {},
    })
  })

  it('salva e lê de volta', () => {
    const choice = {
      ...DEFAULT_PREFERENCES,
      formato: 'alternativas',
      quantidade: 0,
      tempo: true,
      niveis: { a: 'avancado' },
    }
    expect(savePreferences(localStorage, choice)).toBe(true)
    expect(loadPreferences(localStorage)).toEqual(choice)
  })

  it('valor inválido volta ao padrão', () => {
    expect(
      normalizePreferences({
        nivel: 'mestre',
        formato: 'x',
        quantidade: 7,
        tempo: 'sim',
        escondidos: [1, 'git'],
        niveis: { a: 'x', b: 'iniciante' },
      }),
    ).toEqual({ ...DEFAULT_PREFERENCES, escondidos: ['git'], niveis: { b: 'iniciante' } })
    localStorage.setItem('revisao_preferencias', 'x')
    expect(loadPreferences(localStorage)).toEqual(DEFAULT_PREFERENCES)
  })

  it('ao juntar uma cópia, soma níveis e assuntos escondidos e mantém as escolhas atuais', () => {
    const current = { ...DEFAULT_PREFERENCES, formato: 'alternativas', escondidos: ['git'], niveis: { a: 'avancado' } }
    const copy = {
      ...DEFAULT_PREFERENCES,
      quantidade: 30,
      escondidos: ['git', 'docker'],
      niveis: { a: 'iniciante', b: 'iniciante' },
    }
    expect(mergePreferences(current, copy)).toEqual({
      ...current,
      escondidos: ['git', 'docker'],
      niveis: { a: 'avancado', b: 'iniciante' },
    })
  })
})

describe('cartões da pessoa', () => {
  const cartao = { id: 'a', assunto: 'git', pergunta: 'P?', resposta: 'R' }

  it('sem nada salvo, abre vazio, e salvar e ler devolve o cartão', () => {
    expect(loadCards(localStorage)).toEqual([])
    expect(saveCards(localStorage, [cartao])).toBe(true)
    expect(loadCards(localStorage)).toEqual([expect.objectContaining(cartao)])
  })

  it.each(['{quebrado', '{}'])('guarda à parte o texto corrompido %s', (texto) => {
    localStorage.setItem('cartoes', texto)
    expect(loadCards(localStorage)).toEqual([])
    expect(localStorage.getItem('cartoes_backup')).toBe(texto)
  })

  it('sem espaço, devolve falso', () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    expect(saveCards(cheio(), [cartao])).toBe(false)
  })
})
