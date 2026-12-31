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
const AGORA = 1_000_000_000

describe('startTimer', () => {
  it('inicia a tarefa e a marca como ativa', () => {
    const timers = startTimer(emptyTimers(), 'a', AGORA)
    expect(timers.ativa).toBe('a')
    expect(timerOf(timers, 'a')).toMatchObject({ rodando: true, fimEm: AGORA + 25 * MIN })
  })

  it('iniciar B pausa A exatamente onde ela estava', () => {
    const comA = startTimer(emptyTimers(), 'a', AGORA)
    const timers = startTimer(comA, 'b', AGORA + 10 * MIN)
    expect(timers.ativa).toBe('b')
    expect(timerOf(timers, 'a')).toMatchObject({ rodando: false, fimEm: null, restanteMs: 15 * MIN })
    expect(timerOf(timers, 'b').rodando).toBe(true)
    expect(timerOf(comA, 'a').rodando).toBe(true)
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
    const timers = startTimer(emptyTimers(), 'a', AGORA, 10)
    expect(timerOf(timers, 'a', 30)).toMatchObject({ rodando: true, fimEm: AGORA + 10 * MIN })
    expect(advanceTimers(timers, AGORA + 9 * MIN).event).toBeNull()
    expect(advanceTimers(timers, AGORA + 10 * MIN).event).toMatchObject({ focusCompleted: true, minutos: 10 })
  })

  it('pular informa os minutos do foco pulado', () => {
    expect(skipTimer(emptyTimers(), 'a', 10)).toMatchObject({ focusCompleted: true, minutos: 10 })
  })
})

describe('resetTimer', () => {
  it('zera o tempo e tira a tarefa de "em andamento"', () => {
    const timers = resetTimer(startTimer(emptyTimers(), 'a', AGORA), 'a')
    expect(timers.ativa).toBeNull()
    expect(timerOf(timers, 'a')).toMatchObject({ rodando: false, restanteMs: 25 * MIN })
  })

  it('reiniciar A não mexe em B, que está ativa', () => {
    const comB = startTimer(startTimer(emptyTimers(), 'a', AGORA), 'b', AGORA + MIN)
    const timers = resetTimer(comB, 'a')
    expect(timers.ativa).toBe('b')
    expect(timerOf(timers, 'b').rodando).toBe(true)
  })
})

describe('skipTimer', () => {
  it('conta o foco e deixa a pausa da tarefa em andamento', () => {
    const r = skipTimer(startTimer(emptyTimers(), 'a', AGORA), 'a')
    expect(r.focusCompleted).toBe(true)
    expect(r.timers.ativa).toBe('a')
    expect(timerOf(r.timers, 'a')).toMatchObject({ periodo: 'pausaCurta', rodando: false })
  })

  it('pular em B não tira A do posto enquanto A roda', () => {
    const { timers } = skipTimer(startTimer(emptyTimers(), 'a', AGORA), 'b')
    expect(timers.ativa).toBe('a')
    expect(timerOf(timers, 'a').rodando).toBe(true)
  })
})

describe('advanceTimers', () => {
  it('antes do fim devolve o mesmo objeto e nenhum evento', () => {
    const timers = startTimer(emptyTimers(), 'a', AGORA)
    const r = advanceTimers(timers, AGORA + 24 * MIN)
    expect(r.timers).toBe(timers)
    expect(r.event).toBeNull()
  })

  it('no fim do foco, mesmo horas depois, gera um único evento e deixa a pausa esperando', () => {
    const timers = startTimer(emptyTimers(), 'a', AGORA)
    const r = advanceTimers(timers, AGORA + 8 * 60 * MIN)
    expect(r.event).toEqual({
      id: 'a',
      ended: 'foco',
      next: 'pausaCurta',
      fimEm: AGORA + 25 * MIN,
      minutos: 25,
      focusCompleted: true,
    })
    expect(timerOf(r.timers, 'a')).toMatchObject({ periodo: 'pausaCurta', rodando: false, restanteMs: 5 * MIN })
    expect(advanceTimers(r.timers, AGORA + 9 * 60 * MIN).event).toBeNull()
  })
})

describe('keepOnly', () => {
  it('remove timers de tarefas que saíram e limpa a ativa', () => {
    const timers = startTimer(startTimer(emptyTimers(), 'a', AGORA), 'b', AGORA)
    const r = keepOnly(timers, ['a'])
    expect(r.ativa).toBeNull()
    expect(Object.keys(r.porTarefa)).toEqual(['a'])
  })

  it('sem nada a remover devolve o mesmo objeto', () => {
    const timers = startTimer(emptyTimers(), 'a', AGORA)
    expect(keepOnly(timers, ['a', 'b'])).toBe(timers)
  })
})

describe('normalizeTimers', () => {
  const ida = (value, now = AGORA) => normalizeTimers(JSON.parse(JSON.stringify(value)), now)

  it('um timer salvo volta igual', () => {
    const timers = startTimer(emptyTimers(), 'a', AGORA)
    expect(ida(timers, AGORA + MIN)).toEqual(timers)
    const paused = changeTimer(timers, 'a', (e) => pause(e, AGORA + 2 * MIN))
    expect(ida(paused)).toEqual(paused)
  })

  it.each([null, 7, 'x', [], {}, { porTarefa: [] }])('valor inválido (%j) vira vazio', (value) => {
    expect(normalizeTimers(value, AGORA)).toEqual(emptyTimers())
  })

  it('descarta só os timers estragados', () => {
    const bom = { ...initialState(), restanteMs: 3 * MIN }
    const r = ida({
      ativa: 'ruim',
      porTarefa: {
        bom,
        ruim: { ...bom, periodo: 'almoço' },
        herdado: { ...bom, periodo: 'toString' },
        texto: { ...bom, restanteMs: '3' },
        semFim: { ...bom, rodando: true, fimEm: null },
        contagem: { ...bom, focosConcluidos: -1 },
      },
    })
    expect(r).toEqual({ ativa: null, porTarefa: { bom } })
  })

  it('relógio do aparelho atrasado não deixa o período maior que a duração dele', () => {
    const timers = startTimer(emptyTimers(), 'a', AGORA + 60 * MIN)
    expect(timerOf(ida(timers), 'a').fimEm).toBe(AGORA + 25 * MIN)
  })

  it('timer salvo antes da duração por tarefa vale 25 minutos, e valor fora das opções também', () => {
    const { minutos, ...antigo } = { ...initialState(), restanteMs: 20 * MIN }
    expect(minutos).toBe(25)
    for (const a of [antigo, { ...antigo, minutos: 7 }]) {
      expect(timerOf(ida({ ativa: null, porTarefa: { a } }), 'a')).toEqual({ ...antigo, minutos: 25 })
    }
  })

  it('um foco de 10 minutos é limitado a 10', () => {
    const r = ida({ ativa: null, porTarefa: { a: { ...initialState(10), restanteMs: 25 * MIN } } })
    expect(timerOf(r, 'a').restanteMs).toBe(10 * MIN)
  })

  it('restante acima da duração é limitado', () => {
    const r = ida({ ativa: null, porTarefa: { a: { ...initialState(), restanteMs: 99 * MIN } } })
    expect(timerOf(r, 'a').restanteMs).toBe(25 * MIN)
  })

  it('só a tarefa ativa pode estar rodando', () => {
    const rodando = { ...initialState(), rodando: true, fimEm: AGORA + 5 * MIN }
    const r = ida({ ativa: 'a', porTarefa: { a: rodando, b: rodando } })
    expect(timerOf(r, 'a').rodando).toBe(true)
    expect(timerOf(r, 'b')).toMatchObject({ rodando: false, restanteMs: 5 * MIN })
  })
})
