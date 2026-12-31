import { like } from '../../helpers/like'
import { describe, expect, it } from 'vitest'
import { runOutOfTime, answer, status } from '@/cards/schedule'
import type { CardFormat } from '@/cards/model'
import type { CardReview } from '@/cards/schedule'

const TODAY = '2026-12-29'
const dueRecord = (stage: number) => ({ stage, dueDate: TODAY, lastDate: '2026-12-01', reviews: 3, misses: 1 })
const practice = (stage: number) => ({ stage, dueDate: '2027-01-05', lastDate: '2026-12-01', reviews: 3, misses: 1 })
const r = (record: CardReview | undefined, correct: boolean, format: CardFormat = 'flashcards') =>
  answer(record, { correct, format, today: TODAY })

describe('status', () => {
  it.each([
    [undefined, 'new'],
    [dueRecord(2), 'due'],
    [{ ...dueRecord(2), dueDate: '2026-12-01' }, 'due'],
    [practice(2), 'practice'],
  ])('%j é %s', (record, expected) => {
    expect(status(record, TODAY)).toBe(expected)
  })
})

describe('responder', () => {
  it('cartão novo certo volta em 3 dias', () => {
    expect(r(undefined, true)).toEqual({ stage: 1, dueDate: '2027-01-01', lastDate: TODAY, reviews: 1, misses: 0 })
  })

  it('cartão novo errado volta no dia seguinte', () => {
    expect(r(undefined, false)).toEqual({ stage: 0, dueDate: '2026-12-30', lastDate: TODAY, reviews: 1, misses: 1 })
  })

  it.each([
    [0, 1, '2027-01-01'],
    [1, 2, '2027-01-05'],
    [2, 3, '2027-01-13'],
    [3, 4, '2027-01-28'],
    [4, 5, '2027-02-27'],
    [5, 5, '2027-02-27'],
  ])('vencido no passo %i e certo vai para o %i', (stage, newItem, dueDate) => {
    expect(r(dueRecord(stage), true)).toEqual({ stage: newItem, dueDate, lastDate: TODAY, reviews: 4, misses: 1 })
  })

  it('vencido e errado recomeça do dia seguinte', () => {
    expect(r(dueRecord(4), false)).toEqual({ stage: 0, dueDate: '2026-12-30', lastDate: TODAY, reviews: 4, misses: 2 })
  })

  it.each([
    [undefined, 1, '2027-01-01'],
    [dueRecord(1), 2, '2027-01-05'],
    [dueRecord(2), 2, '2027-01-05'],
    [dueRecord(4), 4, '2027-01-28'],
  ])('em verdadeiro ou falso, o acerto avança só até 7 dias', (record, stage, dueDate) => {
    expect(r(record, true, 'true-false')).toMatchObject({ stage, dueDate })
  })

  it('de treino, o registro não muda', () => {
    const record = practice(3)
    expect(r(record, true)).toBe(record)
    expect(r(record, false)).toBe(record)
  })
})

describe('runOutOfTime', () => {
  it('vencido mantém o passo e os contadores, e volta amanhã', () => {
    expect(runOutOfTime(dueRecord(4), TODAY)).toEqual({
      stage: 4,
      dueDate: '2026-12-30',
      lastDate: TODAY,
      reviews: 3,
      misses: 1,
    })
  })

  it('certo no dia seguinte, avança a partir do passo mantido', () => {
    const tomorrow = { correct: true, format: 'multiple-choice', today: '2026-12-30' }
    expect(answer(runOutOfTime(dueRecord(4), TODAY), like(tomorrow))).toMatchObject({ stage: 5, dueDate: '2027-02-28' })
  })

  it('novo continua novo, e o de treino não muda', () => {
    const record = practice(3)
    expect(runOutOfTime(undefined, TODAY)).toBeUndefined()
    expect(runOutOfTime(record, TODAY)).toBe(record)
  })
})
