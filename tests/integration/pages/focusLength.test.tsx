import { act, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../helpers/renderApp'
import { readSaved } from '../../helpers/readSaved'

const MIN = 60_000
const buttonOf = (name: string) => screen.getByRole('button', { name })
const option = (n: number) => screen.getByRole('radio', { name: `${n} minutes` })
const options = () => {
  const group = screen.queryByRole('group', { name: 'Focus minutes' })
  return group ? within(group).getAllByRole<HTMLInputElement>('radio') : []
}
const timed = () => screen.getByRole('timer').textContent

describe('duração do foco por tarefa', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 23, 9, 0))
    localStorage.clear()
    localStorage.setItem(
      'tasks',
      JSON.stringify([
        { id: 'a', title: 'Duolingo', dueDate: '2026-12-23', repeat: 'daily' },
        { id: 'b', title: 'B' },
      ]),
    )
  })
  afterEach(() => vi.useRealTimers())

  it('tarefa antiga vem com 25, e escolher 10 muda o timer na hora e grava só nela', () => {
    renderApp('/task/a')
    expect(options().map((radio) => radio.value)).toEqual(['5', '10', '20', '25', '30'])
    expect(option(25)).toBeChecked()
    expect(timed()).toBe('25:00')
    fireEvent.click(option(10))
    expect(timed()).toBe('10:00')
    expect(readSaved('tasks').map(({ focusMinutes }) => focusMinutes)).toEqual([10, 25])
  })

  it('some com o foco rodando ou pausado, e Restart traz de volta', () => {
    renderApp('/task/a')
    fireEvent.click(option(10))
    fireEvent.click(buttonOf('Start'))
    act(() => vi.advanceTimersByTime(3 * MIN))
    expect(options()).toHaveLength(0)
    fireEvent.click(buttonOf('Pause'))
    expect(options()).toHaveLength(0)
    expect(timed()).toBe('07:00')
    fireEvent.click(buttonOf('Restart'))
    expect(option(10)).toBeChecked()
    expect(timed()).toBe('10:00')
    expect(readSaved('focusSessions')).toBeNull()
  })

  it('um foco de 10 minutos soma 1 pomodoro e 10 minutos, e a próxima herda a duração', () => {
    const { unmount } = renderApp('/task/a')
    fireEvent.click(option(10))
    fireEvent.click(buttonOf('Start'))
    act(() => vi.advanceTimersByTime(10 * MIN + 1000))
    expect(screen.getByText('1 of 1 pomodoros')).toBeInTheDocument()
    expect(timed()).toBe('05:00')
    expect(options()).toHaveLength(0)
    expect(readSaved('focusSessions')).toMatchObject([{ taskId: 'a', minutes: 10 }])
    unmount()
    renderApp('/')
    fireEvent.click(buttonOf('Done: Duolingo'))
    expect(readSaved('tasks')[1]).toMatchObject({ title: 'Duolingo', dueDate: '2026-12-24', focusMinutes: 10 })
  })

  it('com o app fechado, o foco conta com a duração escolhida', () => {
    const app = renderApp('/task/a')
    fireEvent.click(option(5))
    fireEvent.click(buttonOf('Start'))
    app.unmount()
    vi.setSystemTime(new Date(2026, 11, 23, 9, 6))
    renderApp('/task/a')
    expect(readSaved('focusSessions')).toMatchObject([{ at: new Date(2026, 11, 23, 9, 5).toISOString(), minutes: 5 }])
  })

  it('tarefa concluída não oferece as opções', () => {
    localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'A', completed: true }]))
    renderApp('/task/a')
    expect(options()).toHaveLength(0)
  })
})
