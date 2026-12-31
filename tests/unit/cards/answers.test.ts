import { describe, expect, it } from 'vitest'
import { createAnswer, mergeAnswers, normalizeAnswers } from '@/cards/answers'
import { normalizePreferences } from '@/cards/model'
import type { AnswerRecord } from '@/cards/answers'
import type { CardReview } from '@/cards/schedule'

const TODAY = '2027-03-10'
const NOW_ISO = Date.parse('2027-03-10T12:30:00.000Z')
const record = (lastDate: string) => ({ stage: 4, dueDate: TODAY, lastDate, reviews: 5, misses: 1 })
const answer = (extra?: object) =>
  ({
    cardId: 'a',
    at: '2027-03-10T12:30:00.000Z',
    correct: true,
    format: 'multiple-choice',
    days: 30,
    ms: 11240,
    ...extra,
  }) as AnswerRecord
const create = (previous: CardReview | undefined) =>
  createAnswer('a', previous, { correct: true, format: 'multiple-choice', today: TODAY, now: NOW_ISO, ms: 11240.4 })

describe('reviewAnswers', () => {
  it('guarda o que aconteceu e há quantos dias o cartão foi visto', () => {
    expect(create(record('2027-02-08'))).toEqual(answer())
  })

  it('no cartão novo não há dias, e com o relógio atrasado eles não ficam negativos', () => {
    expect(create(undefined).days).toBeNull()
    expect(create(record('2027-03-20')).days).toBe(0)
  })

  it('juntar não repete o mesmo cartão no mesmo instante, e devolve a mesma lista se nada mudou', () => {
    const list = [answer()]
    expect(mergeAnswers(list, [answer()])).toBe(list)
    const other = answer({ cardId: 'b' })
    const later = answer({ at: '2027-03-11T12:30:00.000Z' })
    expect(mergeAnswers(list, [other, later, other])).toEqual([answer(), other, later])
  })

  it('normalizar descarta só os registros inválidos e os campos a mais', () => {
    const added = answer({ days: null })
    const invalid = [
      null,
      3,
      answer({ cardId: '' }),
      answer({ at: 'ontem' }),
      answer({ correct: 'sim' }),
      answer({ format: 'prova' }),
      answer({ days: -1 }),
      answer({ ms: '9' }),
    ]
    expect(normalizeAnswers([answer({ extra: 1 }), ...invalid, added])).toEqual([answer(), added])
    expect(normalizeAnswers({})).toEqual([])
  })
})

describe('LACUNA-03: respostas de um exercício', () => {
  it('o formato fill-blank é guardado, mas não vira o formato preferido dos cartões', () => {
    const record = {
      cardId: 'fill-git-amend',
      at: '2026-12-30T12:00:00.000Z',
      correct: true,
      format: 'fill-blank',
      days: null,
      ms: 900,
    }
    expect(normalizeAnswers([record])).toEqual([record])
    expect(normalizePreferences({ format: 'fill-blank' }).format).toBe('flashcards')
  })
})
