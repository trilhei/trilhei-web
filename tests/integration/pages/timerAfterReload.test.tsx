import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../helpers/renderApp'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { readSaved } from '../../helpers/readSaved'

const MIN = 60_000
const clickOn = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const timed = () => screen.getByRole('timer').textContent
const tasks = () => readSaved('tasks')
const goTo = (router: ReturnType<typeof renderApp>['router'], path: string) => act(() => router.navigate(path))

describe('timer persistente', () => {
  let alerts: ReturnType<typeof fakeAlerts>

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 23, 9, 0))
    localStorage.clear()
    localStorage.setItem(
      'tasks',
      JSON.stringify([
        { id: 'a', title: 'Tarefa A' },
        { id: 'b', title: 'Tarefa B' },
      ]),
    )
    alerts = fakeAlerts()
  })

  afterEach(() => vi.useRealTimers())

  it('sair para a lista e voltar mantém o timer rodando e desconta o tempo fora', async () => {
    const { router } = renderApp('/task/a', { alerts })
    clickOn('Start')
    pass(MIN)
    await goTo(router, '/')
    pass(2 * MIN)
    await goTo(router, '/task/a')
    expect(timed()).toBe('22:00')
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()
  })

  it('recarregar com o timer rodando continua pelo relógio', () => {
    const { unmount } = renderApp('/task/a', { alerts })
    clickOn('Start')
    pass(MIN)
    unmount()
    vi.setSystemTime(Date.now() + 4 * MIN)
    renderApp('/task/a', { alerts })
    expect(timed()).toBe('20:00')
    pass(MIN)
    expect(timed()).toBe('19:00')
  })

  it('recarregar com o timer pausado mostra o mesmo tempo', () => {
    const { unmount } = renderApp('/task/a', { alerts })
    clickOn('Start')
    pass(3 * MIN)
    clickOn('Pause')
    unmount()
    vi.setSystemTime(Date.now() + 60 * MIN)
    renderApp('/task/a', { alerts })
    expect(timed()).toBe('22:00')
    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument()
  })

  it('o foco que termina com a lista aberta conta 1 pomodoro e avisa uma vez', async () => {
    const { router } = renderApp('/task/a', { alerts })
    clickOn('Start')
    await goTo(router, '/')
    pass(25 * MIN + 1_000)
    expect(tasks().map((t) => t.pomodorosDone)).toEqual([1, 0])
    expect(alerts.notify).toHaveBeenCalledTimes(1)
  })

  it('reabrir horas depois do fim do foco conta 1 pomodoro só, sem aviso, e a pausa espera', () => {
    const { unmount } = renderApp('/task/a', { alerts })
    clickOn('Start')
    unmount()
    vi.setSystemTime(Date.now() + 8 * 60 * MIN)
    renderApp('/task/a', { alerts })
    expect(tasks()[0].pomodorosDone).toBe(1)
    expect(screen.getByText('Ready for a short break')).toBeInTheDocument()
    expect(timed()).toBe('05:00')
    expect(alerts.notify).not.toHaveBeenCalled()
  })

  it('iniciar B pausa A onde ela estava', async () => {
    const { router } = renderApp('/task/a', { alerts })
    clickOn('Start')
    pass(10 * MIN)
    await goTo(router, '/task/b')
    expect(timed()).toBe('25:00')
    clickOn('Start')
    pass(5 * MIN)
    expect(timed()).toBe('20:00')
    await goTo(router, '/task/a')
    expect(timed()).toBe('15:00')
    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument()
  })

  it.each([
    ['complete', '/', 'Done: Tarefa A'],
    ['remove', '/task/a', 'Delete task'],
  ])('%s a tarefa encerra o timer dela', async (_, screenText, name) => {
    const { router } = renderApp('/task/a', { alerts })
    clickOn('Start')
    await goTo(router, screenText)
    await act(async () => clickOn(name))
    pass(26 * MIN)
    expect(readSaved('pomodoro')).toEqual({ active: null, byTask: {} })
    expect(tasks().every((t) => t.pomodorosDone === 0)).toBe(true)
    expect(alerts.notify).not.toHaveBeenCalled()
  })

  it('timer salvo corrompido é ignorado e as tarefas ficam intactas', () => {
    localStorage.setItem('pomodoro', '{"ativa":"a","porTarefa":{"a":5}}')
    renderApp('/task/a', { alerts })
    expect(timed()).toBe('25:00')
    expect(tasks()).toHaveLength(2)
  })
})
