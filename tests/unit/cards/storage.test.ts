import { like } from '../../helpers/like'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_PREFERENCES, mergePreferences, normalizePreferences } from '@/cards/model'
import {
  addAnswers,
  addReviews,
  hasPreferences,
  loadCards,
  loadPreferences,
  loadAnswers,
  loadReviews,
  recordAnswer,
  recordTimeOut,
  saveCards,
  savePreferences,
} from '@/cards/storage'
import { normalizeReviews } from '@/cards/schedule'
import { readSaved } from '../../helpers/readSaved'
import type { AnswerRecord, Answer } from '@/cards/answers'

const TODAY = '2026-12-29'
const record = (extra?: object) => ({
  stage: 1,
  dueDate: '2027-01-01',
  lastDate: TODAY,
  reviews: 1,
  misses: 0,
  ...extra,
})
const NOW_ISO = Date.parse('2026-12-29T15:00:00.000Z')
const correct = { correct: true, format: 'flashcards', today: TODAY, now: NOW_ISO, ms: 4000 } as Answer
const full = () => ({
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
    expect(recordAnswer(localStorage, 'a', correct)).toBe(true)
    localStorage.setItem('cardReviews', JSON.stringify({ ...readSaved('cardReviews'), other: record() }))
    recordAnswer(localStorage, 'b', correct)
    expect(Object.keys(readSaved('cardReviews')).sort()).toEqual(['a', 'b', 'other'])
    expect(readSaved('cardReviews').a).toEqual(record())
  })

  it('texto corrompido abre vazio, guarda o original e não toca nas tarefas', () => {
    localStorage.setItem('tasks', '[{"id":"t"}]')
    localStorage.setItem('cardReviews', '{quebrado')
    expect(loadReviews(localStorage)).toEqual({})
    expect(localStorage.getItem('cardReviews_backup')).toBe('{quebrado')
    expect(localStorage.getItem('tasks')).toBe('[{"id":"t"}]')
  })

  it('descarta só os registros inválidos', () => {
    const good = record()
    expect(
      normalizeReviews({
        good,
        stage: record({ stage: 9 }),
        day: record({ dueDate: 'ontem' }),
        nullStorage: null,
        reviews: record({ reviews: -1 }),
      }),
    ).toEqual({ good })
    expect(normalizeReviews([1])).toEqual({})
  })

  it('com o armazenamento cheio, devolve falso', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(recordAnswer(full(), 'a', correct)).toBe(false)
    vi.restoreAllMocks()
  })

  it('o tempo esgotado adia o vencido para amanhã, sem somar erro, e mantém os outros', () => {
    const dueRecord = record({ stage: 4, dueDate: TODAY, lastDate: '2026-11-29' })
    localStorage.setItem('cardReviews', JSON.stringify({ a: dueRecord, b: record() }))
    expect(recordTimeOut(localStorage, 'a', TODAY)).toBe(true)
    expect(readSaved('cardReviews')).toEqual({
      a: { ...dueRecord, dueDate: '2026-12-30', lastDate: TODAY },
      b: record(),
    })
  })

  it('o tempo esgotado em cartão novo ou de treino não grava nada', () => {
    localStorage.setItem('cardReviews', JSON.stringify({ practice: record() }))
    const write = vi.spyOn(Storage.prototype, 'setItem')
    expect(recordTimeOut(localStorage, 'new', TODAY)).toBe(true)
    expect(recordTimeOut(localStorage, 'practice', TODAY)).toBe(true)
    expect(write).not.toHaveBeenCalled()
    vi.restoreAllMocks()
  })

  it('sem espaço, o tempo esgotado devolve falso', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const text = JSON.stringify({ a: record({ dueDate: TODAY, lastDate: '2026-12-26' }) })
    expect(recordTimeOut({ ...full(), getItem: () => text }, 'a', TODAY)).toBe(false)
    vi.restoreAllMocks()
  })

  it('ao juntar, vale a revisão mais recente de cada cartão', () => {
    localStorage.setItem(
      'cardReviews',
      JSON.stringify({ a: record({ lastDate: '2026-12-20' }), b: record({ lastDate: '2026-12-28' }) }),
    )
    const newItems = {
      a: record({ lastDate: '2026-12-25', stage: 3 }),
      b: record({ lastDate: '2026-12-01', stage: 3 }),
      c: record(),
    }
    expect(addReviews(localStorage, newItems)).toBe(true)
    expect(readSaved('cardReviews')).toMatchObject({ a: { stage: 3 }, b: { stage: 1 }, c: { stage: 1 } })
  })
})

describe('histórico de respostas', () => {
  const answer = (extra?: object) =>
    ({
      cardId: 'a',
      at: '2026-12-29T15:00:00.000Z',
      correct: true,
      format: 'flashcards',
      days: null,
      ms: 4000,
      ...extra,
    }) as AnswerRecord

  it('cada resposta que muda a data entra no histórico, com os dias desde a anterior', () => {
    localStorage.setItem('cardReviews', JSON.stringify({ b: record({ dueDate: TODAY, lastDate: '2026-12-22' }) }))
    recordAnswer(localStorage, 'a', correct)
    recordAnswer(localStorage, 'b', { ...correct, correct: false })
    expect(readSaved('reviewAnswers')).toEqual([answer(), answer({ cardId: 'b', correct: false, days: 7 })])
  })

  it('treino e tempo esgotado ficam de fora', () => {
    localStorage.setItem('cardReviews', JSON.stringify({ practice: record(), dueRecord: record({ dueDate: TODAY }) }))
    recordAnswer(localStorage, 'practice', correct)
    recordTimeOut(localStorage, 'due', TODAY)
    recordTimeOut(localStorage, 'new', TODAY)
    expect(readSaved('reviewAnswers')).toBeNull()
  })

  it('mantém o que outra aba gravou e descarta o que passou de 12 meses', () => {
    const oldTask = answer({ cardId: 'velha', at: '2025-12-28T15:00:00.000Z' })
    const otherTab = answer({ cardId: 'outra', at: '2026-01-29T15:00:00.000Z' })
    localStorage.setItem('reviewAnswers', JSON.stringify([oldTask, otherTab]))
    recordAnswer(localStorage, 'a', correct)
    expect(readSaved('reviewAnswers')).toEqual([otherTab, answer()])
  })

  it('texto corrompido abre vazio, e as tarefas e as datas continuam', () => {
    localStorage.setItem('tasks', '[{"id":"t"}]')
    localStorage.setItem('cardReviews', JSON.stringify({ b: record() }))
    localStorage.setItem('reviewAnswers', '{quebrado')
    expect(loadAnswers(localStorage)).toEqual([])
    recordAnswer(localStorage, 'a', correct)
    expect(readSaved('reviewAnswers')).toEqual([answer()])
    expect(Object.keys(readSaved('cardReviews'))).toEqual(['b', 'a'])
    expect(localStorage.getItem('tasks')).toBe('[{"id":"t"}]')
  })

  it.each([
    ['reviewAnswers', true, ['cardReviews']],
    ['cardReviews', false, []],
  ])('sem espaço para %s, salva o que dá na ordem certa', (fullKey, wasSaved, keys) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (key === fullKey) throw new Error('QuotaExceeded')
      return original.call(this, key, value)
    })
    expect(recordAnswer(localStorage, 'a', correct)).toBe(wasSaved)
    expect(Object.keys(localStorage)).toEqual(keys)
    vi.restoreAllMocks()
  })

  it('acrescentar as mesmas respostas outra vez não muda nada', () => {
    const list = [answer(), answer({ cardId: 'b' })]
    expect(addAnswers(localStorage, list, NOW_ISO)).toBe(true)
    expect(addAnswers(localStorage, list, NOW_ISO)).toBe(true)
    expect(readSaved('reviewAnswers')).toEqual(list)
  })
})

describe('preferências', () => {
  it('na primeira vez, sugere tudo, em flashcards, com 10 cartões', () => {
    expect(loadPreferences(localStorage)).toEqual({
      level: null,
      format: 'flashcards',
      count: 10,
      timed: false,
      hidden: [],
      levels: {},
    })
  })

  it('salva e lê de volta', () => {
    const choice = {
      ...DEFAULT_PREFERENCES,
      format: 'multiple-choice',
      count: 0,
      timed: true,
      levels: { a: 'advanced' },
    }
    expect(savePreferences(localStorage, like(choice))).toBe(true)
    expect(loadPreferences(localStorage)).toEqual(choice)
  })

  it('diz se já há alguma gravada', () => {
    expect(hasPreferences(localStorage)).toBe(false)
    savePreferences(localStorage, DEFAULT_PREFERENCES)
    expect(hasPreferences(localStorage)).toBe(true)
  })

  it('valor inválido volta ao padrão', () => {
    expect(
      normalizePreferences({
        level: 'mestre',
        format: 'x',
        count: 7,
        timed: 'sim',
        hidden: [1, 'git'],
        levels: { a: 'x', b: 'beginner' },
      }),
    ).toEqual({ ...DEFAULT_PREFERENCES, hidden: ['git'], levels: { b: 'beginner' } })
    localStorage.setItem('reviewPreferences', 'x')
    expect(loadPreferences(localStorage)).toEqual(DEFAULT_PREFERENCES)
  })

  it('ao juntar uma cópia, soma níveis e assuntos escondidos e mantém as escolhas atuais', () => {
    const current = { ...DEFAULT_PREFERENCES, format: 'multiple-choice', hidden: ['git'], levels: { a: 'advanced' } }
    const copy = {
      ...DEFAULT_PREFERENCES,
      count: 30,
      hidden: ['git', 'docker'],
      levels: { a: 'beginner', b: 'beginner' },
    }
    expect(mergePreferences(like(current), like(copy))).toEqual({
      ...current,
      hidden: ['git', 'docker'],
      levels: { a: 'advanced', b: 'beginner' },
    })
  })
})

describe('cartões da pessoa', () => {
  const cardId = { id: 'a', topic: 'git', question: 'P?', answer: 'R' }

  it('sem nada salvo, abre vazio, e salvar e ler devolve o cartão', () => {
    expect(loadCards(localStorage)).toEqual([])
    expect(saveCards(localStorage, [like(cardId)])).toBe(true)
    expect(loadCards(localStorage)).toEqual([expect.objectContaining(cardId)])
  })

  it.each(['{quebrado', '{}'])('guarda à parte o texto corrompido %s', (text) => {
    localStorage.setItem('cards', text)
    expect(loadCards(localStorage)).toEqual([])
    expect(localStorage.getItem('cards_backup')).toBe(text)
  })

  it('sem espaço, devolve falso', () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    expect(saveCards(full(), [like(cardId)])).toBe(false)
  })
})
