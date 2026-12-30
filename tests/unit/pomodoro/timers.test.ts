import { describe, expect, it } from 'vitest'
import { initialState } from '@/pomodoro/pomodoro'
import {
  changeTimer,
  advanceTimers,
  startTimer,
  keepOnly,
  normalizeTimers,
  skipTimer,
  resetTimer,
  timerOf,
  emptyTimers,
} from '@/pomodoro/timers'
import { pause } from '@/pomodoro/pomodoro'

const MIN = 60_000
const NOW_ISO = 1_000_000_000

describe('startTimer', () => {
  it('inicia a tarefa e a marca como ativa', () => {
    const timers = startTimer(emptyTimers(), 'a', NOW_ISO)
    expect(timers.active).toBe('a')
    expect(timerOf(timers, 'a')).toMatchObject({ running: true, endsAt: NOW_ISO + 25 * MIN })
  })

  it('iniciar B pausa A exatamente onde ela estava', () => {
    const withA = startTimer(emptyTimers(), 'a', NOW_ISO)
    const timers = startTimer(withA, 'b', NOW_ISO + 10 * MIN)
    expect(timers.active).toBe('b')
    expect(timerOf(timers, 'a')).toMatchObject({ running: false, endsAt: null, remainingMs: 15 * MIN })
    expect(timerOf(timers, 'b').running).toBe(true)
    expect(timerOf(withA, 'a').running).toBe(true)
  })
})

describe('timerOf', () => {
  it('tarefa sem timer começa no estado inicial, mesmo com id igual a nome de propriedade de objeto', () => {
    expect(timerOf(emptyTimers(), 'x')).toEqual(initialState())
    expect(timerOf(emptyTimers(), 'toString')).toEqual(initialState())
  })
})

describe('duração por tarefa', () => {
  it('o foco usa os minutos da tarefa e conta com eles, mesmo que a tarefa mude no meio', () => {
    const timers = startTimer(emptyTimers(), 'a', NOW_ISO, 10)
    expect(timerOf(timers, 'a', 30)).toMatchObject({ running: true, endsAt: NOW_ISO + 10 * MIN })
    expect(advanceTimers(timers, NOW_ISO + 9 * MIN).event).toBeNull()
    expect(advanceTimers(timers, NOW_ISO + 10 * MIN).event).toMatchObject({ focusCompleted: true, minutes: 10 })
  })

  it('pular informa os minutos do foco pulado', () => {
    expect(skipTimer(emptyTimers(), 'a', 10)).toMatchObject({ focusCompleted: true, minutes: 10 })
  })
})

describe('resetTimer', () => {
  it('zera o tempo e tira a tarefa de "em andamento"', () => {
    const timers = resetTimer(startTimer(emptyTimers(), 'a', NOW_ISO), 'a')
    expect(timers.active).toBeNull()
    expect(timerOf(timers, 'a')).toMatchObject({ running: false, remainingMs: 25 * MIN })
  })

  it('reiniciar A não mexe em B, que está ativa', () => {
    const withB = startTimer(startTimer(emptyTimers(), 'a', NOW_ISO), 'b', NOW_ISO + MIN)
    const timers = resetTimer(withB, 'a')
    expect(timers.active).toBe('b')
    expect(timerOf(timers, 'b').running).toBe(true)
  })
})

describe('skipTimer', () => {
  it('conta o foco e deixa a pausa da tarefa em andamento', () => {
    const r = skipTimer(startTimer(emptyTimers(), 'a', NOW_ISO), 'a')
    expect(r.focusCompleted).toBe(true)
    expect(r.timers.active).toBe('a')
    expect(timerOf(r.timers, 'a')).toMatchObject({ period: 'shortBreak', running: false })
  })

  it('pular em B não tira A do posto enquanto A roda', () => {
    const { timers } = skipTimer(startTimer(emptyTimers(), 'a', NOW_ISO), 'b')
    expect(timers.active).toBe('a')
    expect(timerOf(timers, 'a').running).toBe(true)
  })
})

describe('advanceTimers', () => {
  it('antes do fim devolve o mesmo objeto e nenhum evento', () => {
    const timers = startTimer(emptyTimers(), 'a', NOW_ISO)
    const r = advanceTimers(timers, NOW_ISO + 24 * MIN)
    expect(r.timers).toBe(timers)
    expect(r.event).toBeNull()
  })

  it('no fim do foco, mesmo horas depois, gera um único evento e deixa a pausa esperando', () => {
    const timers = startTimer(emptyTimers(), 'a', NOW_ISO)
    const r = advanceTimers(timers, NOW_ISO + 8 * 60 * MIN)
    expect(r.event).toEqual({
      id: 'a',
      ended: 'focus',
      next: 'shortBreak',
      endsAt: NOW_ISO + 25 * MIN,
      minutes: 25,
      focusCompleted: true,
    })
    expect(timerOf(r.timers, 'a')).toMatchObject({ period: 'shortBreak', running: false, remainingMs: 5 * MIN })
    expect(advanceTimers(r.timers, NOW_ISO + 9 * 60 * MIN).event).toBeNull()
  })
})

describe('keepOnly', () => {
  it('remove timers de tarefas que saíram e limpa a ativa', () => {
    const timers = startTimer(startTimer(emptyTimers(), 'a', NOW_ISO), 'b', NOW_ISO)
    const r = keepOnly(timers, ['a'])
    expect(r.active).toBeNull()
    expect(Object.keys(r.byTask)).toEqual(['a'])
  })

  it('sem nada a remover devolve o mesmo objeto', () => {
    const timers = startTimer(emptyTimers(), 'a', NOW_ISO)
    expect(keepOnly(timers, ['a', 'b'])).toBe(timers)
  })
})

describe('normalizeTimers', () => {
  const roundTrip = (value: unknown, now = NOW_ISO) => normalizeTimers(JSON.parse(JSON.stringify(value)), now)

  it('um timer salvo volta igual', () => {
    const timers = startTimer(emptyTimers(), 'a', NOW_ISO)
    expect(roundTrip(timers, NOW_ISO + MIN)).toEqual(timers)
    const paused = changeTimer(timers, 'a', (e) => pause(e, NOW_ISO + 2 * MIN))
    expect(roundTrip(paused)).toEqual(paused)
  })

  it.each([null, 7, 'x', [], {}, { byTask: [] }])('valor inválido (%j) vira vazio', (value) => {
    expect(normalizeTimers(value, NOW_ISO)).toEqual(emptyTimers())
  })

  it('descarta só os timers estragados', () => {
    const good = { ...initialState(), remainingMs: 3 * MIN }
    const r = roundTrip({
      active: 'ruim',
      byTask: {
        good,
        bad: { ...good, period: 'almoço' },
        inherited: { ...good, period: 'toString' },
        text: { ...good, remainingMs: '3' },
        endless: { ...good, running: true, endsAt: null },
        counting: { ...good, completedFocuses: -1 },
      },
    })
    expect(r).toEqual({ active: null, byTask: { good } })
  })

  it('relógio do aparelho atrasado não deixa o período maior que a duração dele', () => {
    const timers = startTimer(emptyTimers(), 'a', NOW_ISO + 60 * MIN)
    expect(timerOf(roundTrip(timers), 'a').endsAt).toBe(NOW_ISO + 25 * MIN)
  })

  it('timer salvo antes da duração por tarefa vale 25 minutos, e valor fora das opções também', () => {
    const { minutes, ...old } = { ...initialState(), remainingMs: 20 * MIN }
    expect(minutes).toBe(25)
    for (const a of [old, { ...old, minutes: 7 }]) {
      expect(timerOf(roundTrip({ active: null, byTask: { a } }), 'a')).toEqual({ ...old, minutes: 25 })
    }
  })

  it('um foco de 10 minutos é limitado a 10', () => {
    const r = roundTrip({ active: null, byTask: { a: { ...initialState(10), remainingMs: 25 * MIN } } })
    expect(timerOf(r, 'a').remainingMs).toBe(10 * MIN)
  })

  it('restante acima da duração é limitado', () => {
    const r = roundTrip({ active: null, byTask: { a: { ...initialState(), remainingMs: 99 * MIN } } })
    expect(timerOf(r, 'a').remainingMs).toBe(25 * MIN)
  })

  it('só a tarefa ativa pode estar rodando', () => {
    const running = { ...initialState(), running: true, endsAt: NOW_ISO + 5 * MIN }
    const r = roundTrip({ active: 'a', byTask: { a: running, b: running } })
    expect(timerOf(r, 'a').running).toBe(true)
    expect(timerOf(r, 'b')).toMatchObject({ running: false, remainingMs: 5 * MIN })
  })
})
