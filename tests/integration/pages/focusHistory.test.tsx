import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../helpers/renderApp'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { readSaved } from '../../helpers/readSaved'

const MIN = 60_000
const START = new Date(2026, 11, 23, 9, 0).getTime()
const clickOn = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const alerts = fakeAlerts()

describe('histórico de focos', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(START)
    localStorage.clear()
    localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'Tarefa A' }]))
  })

  afterEach(() => {
    delete (navigator as { locks?: LockManager }).locks
    vi.useRealTimers()
  })

  it('o foco que termina gera um registro com o horário do fim, e a pausa não gera', () => {
    renderApp('/task/a', { alerts })
    clickOn('Start')
    pass(25 * MIN + 1_000)
    clickOn('Start')
    pass(5 * MIN + 1_000)
    expect(readSaved('focusSessions')).toEqual([
      {
        id: `a:${START + 25 * MIN}`,
        taskId: 'a',
        title: 'Tarefa A',
        at: new Date(START + 25 * MIN).toISOString(),
        minutes: 25,
      },
    ])
  })

  it('o foco pulado também gera registro', () => {
    renderApp('/task/a', { alerts })
    clickOn('Start')
    pass(10 * MIN)
    clickOn('Skip to break')
    expect(readSaved('focusSessions')).toHaveLength(1)
    expect(readSaved('tasks')[0].pomodorosDone).toBe(1)
  })

  it('se outra aba já registrou o mesmo foco, o pomodoro não é somado de novo', () => {
    renderApp('/task/a', { alerts })
    clickOn('Start')
    localStorage.setItem(
      'focusSessions',
      JSON.stringify([{ id: `a:${START + 25 * MIN}`, taskId: 'a', title: 'Tarefa A', at: '2026-12-23T12:25:00.000Z' }]),
    )
    pass(25 * MIN + 1_000)
    expect(readSaved('focusSessions')).toHaveLength(1)
    expect(readSaved('tasks')[0].pomodorosDone).toBe(0)
  })

  it('com navigator.locks, a contagem acontece dentro da trava', async () => {
    const request = vi.fn(async (_, task) => task())
    Object.defineProperty(navigator, 'locks', { value: { request }, configurable: true })
    renderApp('/task/a', { alerts })
    await act(async () => clickOn('Skip to break'))
    expect(request).toHaveBeenCalledExactlyOnceWith('pomodoro-focuses', expect.any(Function))
    expect(readSaved('tasks')[0].pomodorosDone).toBe(1)
  })

  it('excluir a tarefa mantém os focos registrados', async () => {
    renderApp('/task/a', { alerts })
    clickOn('Skip to break')
    await act(async () => clickOn('Delete task'))
    expect(readSaved('tasks')).toEqual([])
    expect(readSaved('focusSessions')).toHaveLength(1)
  })
})
