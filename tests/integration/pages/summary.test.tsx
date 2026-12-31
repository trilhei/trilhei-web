import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../helpers/renderApp'

const focus = (id: string, ...data: number[]) => ({
  id,
  taskId: 'a',
  title: 'A',
  at: new Date(...(data as [number, number])).toISOString(),
  ...(id === '3' && { minutes: 10 }),
})
const buttonOf = (name: string) => screen.getByRole('button', { name })

describe('resumo da semana', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 23, 9, 0))
    localStorage.clear()
    localStorage.setItem(
      'focusSessions',
      JSON.stringify([
        focus('1', 2026, 11, 21, 9),
        focus('2', 2026, 11, 21, 10),
        focus('3', 2026, 11, 23, 8),
        focus('4', 2026, 11, 15, 8),
      ]),
    )
    localStorage.setItem(
      'tasks',
      JSON.stringify([
        {
          id: 'a',
          title: 'Relatório',
          completed: true,
          completedAt: new Date(2026, 11, 22).toISOString(),
          pomodorosEstimated: 2,
          pomodorosDone: 3,
        },
        { id: 'b', title: 'Aberta', pomodorosDone: 1 },
      ]),
    )
  })
  afterEach(() => vi.useRealTimers())

  it('abre pelo menu e mostra os minutos de cada dia e os totais, contando 25 nos focos antigos', () => {
    renderApp('/')
    fireEvent.click(screen.getByRole('link', { name: 'Summary' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Weekly summary' })).toBeInTheDocument()
    expect(screen.getByText('Dec 21 to Dec 27')).toBeInTheDocument()
    const days = within(screen.getByRole('list', { name: 'Focus time per day' })).getAllByRole('listitem')
    expect(days.map((li) => li.textContent)).toEqual([
      'Mon50 min',
      'Tue0 min',
      'Wed10 min',
      'Thu0 min',
      'Fri0 min',
      'Sat0 min',
      'Sun0 min',
    ])
    expect(screen.getByText('Focus time').parentElement).toHaveTextContent('1 h')
    expect(screen.getByText('Task completed').parentElement).toHaveTextContent('1')
  })

  it('lista o que foi feito, com o estimado contra o feito', () => {
    renderApp('/summary')
    const list = within(screen.getByRole('list', { name: 'What you did' })).getAllByRole('listitem')
    expect(list).toHaveLength(1)
    expect(list[0]).toHaveTextContent('RelatórioCompleted, estimated 2, did 31 h')
  })

  it('navega entre semanas e não passa da atual', () => {
    renderApp('/summary')
    expect(buttonOf('Next week')).toBeDisabled()
    fireEvent.click(buttonOf('Previous week'))
    expect(screen.getByText('Dec 14 to Dec 20')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'What you did' })).toHaveTextContent(
      'RelatórioNot completed, estimated 2, did 325 min',
    )
    expect(screen.getByText('Tasks completed').parentElement).toHaveTextContent('0')
    fireEvent.click(buttonOf('Previous week'))
    expect(screen.getByText('Nothing recorded this week.')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Focus time per day' })).toBeNull()
    fireEvent.click(buttonOf('Next week'))
    fireEvent.click(buttonOf('Next week'))
    expect(screen.getByText('Dec 21 to Dec 27')).toBeInTheDocument()
  })
})
