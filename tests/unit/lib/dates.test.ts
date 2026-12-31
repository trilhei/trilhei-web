import { describe, expect, it } from 'vitest'
import { en } from '@/language/en'
import {
  capitalized,
  dateAndTime,
  daysPending,
  discardOld,
  fullMonth,
  monthAndDay,
  weekdayAndDate,
  weekdays,
  yearIfDifferent,
} from '@/lib/dates'

const HOUR = 60 * 60 * 1000
const CREATED_AT = new Date(2026, 0, 5, 9, 7).getTime()

const task = (extra = {}) => ({
  completed: false,
  createdAt: new Date(CREATED_AT).toISOString(),
  ...extra,
})

const EN = 'en-US'
const created = (date: Date) => en.tasks.created(dateAndTime(date.toISOString(), EN))

describe('quando a tarefa foi criada', () => {
  it('formata como "Created Jan 5, 9:07 AM" no fuso local, com minutos de dois dígitos', () => {
    expect(created(new Date(CREATED_AT))).toBe('Created Jan 5, 9:07 AM')
  })

  it.each([
    [0, '12:05 AM'],
    [11, '11:05 AM'],
    [12, '12:05 PM'],
    [23, '11:05 PM'],
  ])('usa 12 horas: %i h vira %s', (time, text) => {
    expect(created(new Date(2026, 11, 31, time, 5))).toBe(`Created Dec 31, ${text}`)
  })
})

describe('datas nos dois idiomas', () => {
  const PT = 'pt-BR'
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  const everyMonth = MONTHS.map((_, index) => `2026-${String(index + 1).padStart(2, '0')}-01`)

  it('o dia da semana e a data, em inglês como antes e em português sem ponto', () => {
    expect(weekdayAndDate('2026-12-23', EN)).toBe('Wed, Dec 23')
    expect(weekdayAndDate('2026-12-23', PT)).toBe('qua, 23 de dez')
    expect(capitalized(weekdayAndDate('2026-12-23', PT))).toBe('Qua, 23 de dez')
  })

  it('todos os meses curtos', () => {
    expect(everyMonth.map((day) => monthAndDay(day, EN))).toEqual(MONTHS.map((month) => `${month} 1`))
    expect(everyMonth.map((day) => monthAndDay(day, PT))).toEqual(MESES.map((month) => `1 de ${month}`))
  })

  it('o mês inteiro com o ano', () => {
    expect(fullMonth('2026-03-15', EN)).toBe('March 2026')
    expect(capitalized(fullMonth('2026-03-15', PT))).toBe('Março de 2026')
  })

  it('os dias da semana, a partir de domingo', () => {
    expect(weekdays(EN)).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])
    expect(weekdays(PT)).toEqual(['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'])
  })

  it('o ano só aparece quando é outro', () => {
    expect(yearIfDifferent('2026-01-05', '2026-12-23', PT)).toBe('')
    expect(monthAndDay('2027-01-05', EN) + yearIfDifferent('2027-01-05', '2026-12-23', EN)).toBe('Jan 5, 2027')
    expect(monthAndDay('2027-01-05', PT) + yearIfDifferent('2027-01-05', '2026-12-23', PT)).toBe('5 de jan de 2027')
  })

  it('a hora segue o relógio de cada idioma, sem espaço especial', () => {
    const at = (hours: number) => new Date(2026, 0, 5, hours, 7).toISOString()
    expect(dateAndTime(at(9), EN)).toBe('Jan 5, 9:07 AM')
    expect(dateAndTime(at(9), PT)).toBe('5 de jan, 09:07')
    expect(dateAndTime(at(0), PT)).toBe('5 de jan, 00:07')
    expect(dateAndTime(at(23), PT)).toBe('5 de jan, 23:07')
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
