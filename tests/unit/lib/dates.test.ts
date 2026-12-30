import { describe, expect, it } from 'vitest'
import { discardOld, daysPending, formatCreatedAt } from '@/lib/dates'

const HOUR = 60 * 60 * 1000
const CREATED_AT = new Date(2026, 0, 5, 9, 7).getTime()

const task = (extra = {}) => ({
  completed: false,
  createdAt: new Date(CREATED_AT).toISOString(),
  ...extra,
})

describe('formatCreatedAt', () => {
  it('formata como "Created Jan 5, 9:07 AM" no fuso local, com minutos de dois dígitos', () => {
    expect(formatCreatedAt(new Date(CREATED_AT).toISOString())).toBe('Created Jan 5, 9:07 AM')
  })

  it.each([
    [0, '12:05 AM'],
    [11, '11:05 AM'],
    [12, '12:05 PM'],
    [23, '11:05 PM'],
  ])('usa 12 horas: %i h vira %s', (time, text) => {
    expect(formatCreatedAt(new Date(2026, 11, 31, time, 5).toISOString())).toBe(`Created Dec 31, ${text}`)
  })
})

describe('daysPending', () => {
  it('devolve null com menos de 24 horas', () => {
    expect(daysPending(task(), CREATED_AT + 24 * HOUR - 60 * 1000)).toBeNull()
  })

  it('devolve 1 com exatamente 24 horas', () => {
    expect(daysPending(task(), CREATED_AT + 24 * HOUR)).toBe(1)
  })

  it('arredonda para baixo: 49 horas dão 2 dias', () => {
    expect(daysPending(task(), CREATED_AT + 49 * HOUR)).toBe(2)
  })

  it('arredonda para baixo mesmo passando da metade do dia: 36 horas dão 1 dia', () => {
    expect(daysPending(task(), CREATED_AT + 36 * HOUR)).toBe(1)
  })

  it('devolve null para tarefa concluída, mesmo antiga', () => {
    expect(daysPending(task({ completed: true }), CREATED_AT + 100 * HOUR)).toBeNull()
  })
})

describe('discardOld', () => {
  it('registro com 12 meses sai, e o de um dia a menos fica', () => {
    const oldValue = { at: '2025-12-23T12:00:00.000Z' }
    const almost = { at: '2025-12-24T12:00:00.000Z' }
    expect(discardOld([oldValue, almost], Date.parse('2026-12-23T12:00:00.000Z'))).toEqual([almost])
  })
})
