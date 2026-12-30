import { like } from '../../helpers/like'
import { describe, expect, it } from 'vitest'
import {
  FOCUS_MINUTES,
  BREAKS,
  advance,
  withMinutes,
  durationOf,
  initialState,
  formatMmSs,
  start,
  currentStep,
  pause,
  nextPeriod,
  reset,
  remaining,
  skip,
  backToFocus,
  inLastStretch,
} from '@/pomodoro/pomodoro'
import type { TimerState } from '@/pomodoro/pomodoro'

const MIN = 60_000
const T0 = 1_000_000

function concluirPeriodo(state: TimerState, now: number) {
  const running = start(state, now)
  return advance(running, now + running.remainingMs)
}

describe('pomodoro', () => {
  it('oferece focos de 5 a 30 minutos, com pausas fixas de 5 e 15', () => {
    expect(FOCUS_MINUTES).toEqual([5, 10, 20, 25, 30])
    expect(BREAKS).toEqual({ shortBreak: 5 * MIN, longBreak: 15 * MIN })
    expect(durationOf({ period: 'focus', minutes: 10 })).toBe(10 * MIN)
    expect(durationOf({ period: 'shortBreak', minutes: 10 })).toBe(5 * MIN)
  })

  it('começa em foco, pausado, com 25 minutos e nenhum foco concluído', () => {
    expect(initialState()).toEqual({
      period: 'focus',
      running: false,
      endsAt: null,
      remainingMs: 25 * MIN,
      completedFocuses: 0,
      minutes: 25,
    })
  })

  it('iniciar define fimEm = agora + restante', () => {
    const s = start(initialState(), T0)
    expect(s.running).toBe(true)
    expect(s.endsAt).toBe(T0 + 25 * MIN)
  })

  it('restante é fimEm - agora enquanto roda', () => {
    const s = start(initialState(), T0)
    expect(remaining(s, T0 + 3 * MIN)).toBe(22 * MIN)
  })

  it('restante nunca é negativo', () => {
    const s = start(initialState(), T0)
    expect(remaining(s, T0 + 30 * MIN)).toBe(0)
  })

  it('pausar congela o restante e retomar continua dele', () => {
    const paused = pause(start(initialState(), T0), T0 + 10 * MIN)
    expect(paused.running).toBe(false)
    expect(remaining(paused, T0 + 99 * MIN)).toBe(15 * MIN)
    const retomado = start(paused, T0 + 50 * MIN)
    expect(retomado.endsAt).toBe(T0 + 65 * MIN)
  })

  it('reiniciar volta ao início do período atual, pausado', () => {
    const s = reset(start(initialState(), T0))
    expect(s).toEqual(initialState())
  })

  it('avancar antes do fim não muda nada', () => {
    const s = start(initialState(), T0)
    expect(advance(s, T0 + MIN)).toEqual({ state: s, focusCompleted: false })
  })

  it('fim do foco sinaliza focoConcluido e prepara a pausa curta pausada', () => {
    const { state, focusCompleted } = concluirPeriodo(initialState(), T0)
    expect(focusCompleted).toBe(true)
    expect(state).toEqual({
      period: 'shortBreak',
      running: false,
      endsAt: null,
      remainingMs: 5 * MIN,
      completedFocuses: 1,
      minutes: 25,
    })
  })

  it('fim de uma pausa não sinaliza focoConcluido e volta ao foco', () => {
    const depoisDoFoco = concluirPeriodo(initialState(), T0).state
    const { state, focusCompleted } = concluirPeriodo(depoisDoFoco, T0)
    expect(focusCompleted).toBe(false)
    expect(state.period).toBe('focus')
    expect(state.completedFocuses).toBe(1)
  })

  it('o ciclo é foco, curta, foco, curta, foco, curta, foco, longa', () => {
    const periodos = []
    let s = initialState()
    for (let i = 0; i < 8; i += 1) {
      s = concluirPeriodo(s, T0).state
      periodos.push(s.period)
    }
    expect(periodos).toEqual([
      'shortBreak',
      'focus',
      'shortBreak',
      'focus',
      'shortBreak',
      'focus',
      'longBreak',
      'focus',
    ])
  })

  it('proximoPeriodo escolhe a pausa longa a cada 4 focos', () => {
    expect(nextPeriod('focus', 4)).toBe('longBreak')
    expect(nextPeriod('focus', 5)).toBe('shortBreak')
    expect(nextPeriod('longBreak', 4)).toBe('focus')
  })

  it.each([
    [25 * MIN, '25:00'],
    [61_000, '01:01'],
    [59_001, '01:00'],
    [0, '00:00'],
  ])('formatarMmSs(%i) = %s', (ms, text) => {
    expect(formatMmSs(ms)).toBe(text)
  })

  it('passoAtual devolve o primeiro passo não feito', () => {
    const task = {
      title: 'Declarar IR',
      subtasks: [
        { id: '1', title: 'Juntar informes', done: true },
        { id: '2', title: 'Baixar o programa', done: false },
        { id: '3', title: 'Preencher', done: false },
      ],
    }
    expect(currentStep(task)).toBe('Baixar o programa')
  })

  it('passoAtual devolve o título da tarefa quando não há passo pendente', () => {
    expect(currentStep({ title: 'Declarar IR', subtasks: [{ id: '1', title: 'x', done: true }] })).toBe('Declarar IR')
    expect(currentStep({ title: 'Declarar IR', subtasks: [] })).toBe('Declarar IR')
  })

  describe('skip', () => {
    const T = 1_000_000
    it('no foco, conta o pomodoro e vai para a pausa curta parada com 5 minutos', () => {
      const running = start(initialState(), T)
      const { state, focusCompleted } = skip(running)
      expect(focusCompleted).toBe(true)
      expect(state).toEqual({
        period: 'shortBreak',
        running: false,
        endsAt: null,
        remainingMs: BREAKS.shortBreak,
        completedFocuses: 1,
        minutes: 25,
      })
    })

    it('pular o 4º foco leva à pausa longa', () => {
      const { state } = skip({ ...initialState(), completedFocuses: 3 })
      expect(state.period).toBe('longBreak')
      expect(state.remainingMs).toBe(BREAKS.longBreak)
    })

    it('na pausa, vai para o foco sem contar pomodoro', () => {
      const pausa = {
        period: 'shortBreak',
        running: true,
        endsAt: T,
        remainingMs: BREAKS.shortBreak,
        completedFocuses: 1,
        minutes: 10,
      }
      const { state, focusCompleted } = skip(like(pausa))
      expect(focusCompleted).toBe(false)
      expect(state).toEqual({
        period: 'focus',
        running: false,
        endsAt: null,
        remainingMs: 10 * MIN,
        completedFocuses: 1,
        minutes: 10,
      })
    })
  })

  describe('backToFocus', () => {
    it('na pausa, volta para um foco novo com a duração da tarefa, parado, sem mexer na contagem', () => {
      const pausa = {
        period: 'longBreak',
        running: true,
        endsAt: 5,
        remainingMs: BREAKS.longBreak,
        completedFocuses: 4,
        minutes: 10,
      }
      expect(backToFocus(like(pausa))).toEqual({
        period: 'focus',
        running: false,
        endsAt: null,
        remainingMs: 10 * MIN,
        completedFocuses: 4,
        minutes: 10,
      })
    })

    it('no foco, não muda nada', () => {
      const focus = initialState()
      expect(backToFocus(focus)).toBe(focus)
    })
  })
})

describe('withMinutes', () => {
  const T = 1_000_000

  it('antes de começar, a duração nova vale na hora', () => {
    expect(withMinutes(initialState(), 10)).toEqual(initialState(10))
  })

  it('foco rodando ou pausado no meio mantém a duração com que começou', () => {
    const running = start(initialState(), T)
    const paused = pause(running, T + MIN)
    expect(withMinutes(running, 10)).toBe(running)
    expect(withMinutes(paused, 10)).toBe(paused)
  })

  it('na pausa, a duração nova vale para o próximo foco', () => {
    const pausa = skip(initialState()).state
    const mudada = withMinutes(pausa, 10)
    expect(mudada.remainingMs).toBe(5 * MIN)
    expect(backToFocus(mudada).remainingMs).toBe(10 * MIN)
  })
})

describe('inLastStretch', () => {
  const FIM = 1_000_000_000
  const running = (remainingMs = 25 * 60_000) => ({ ...initialState(), running: true, endsAt: FIM, remainingMs })
  const faltando = (seconds: number) => FIM - seconds * 1_000

  it.each([
    ['com mais de 1 minuto', 60.1, false],
    ['com 1 minuto', 60, true],
    ['com 30 segundos, depois de um atraso', 30, true],
    ['com 29 segundos, porque a hora já passou', 29, false],
    ['no fim', 0, false],
  ])('%s', (_caso, seconds, esperado) => {
    expect(inLastStretch(running(), faltando(seconds))).toBe(esperado)
  })

  it('não vale para a sessão retomada com menos de 1 minuto nem para a pausada', () => {
    expect(inLastStretch(running(50_000), faltando(50))).toBe(false)
    expect(inLastStretch({ ...initialState(), remainingMs: 50_000 }, faltando(50))).toBe(false)
  })
})
