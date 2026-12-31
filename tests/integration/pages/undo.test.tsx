import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../helpers/renderApp'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { readSaved } from '../../helpers/readSaved'

const MIN = 60_000
const ids = () => readSaved('tasks').map((t) => t.id)
const buttonOf = (name: string) => screen.getByRole('button', { name })
const remove = async (router: ReturnType<typeof renderApp>['router'], id: string) => {
  await act(() => router.navigate(`/task/${id}`))
  await act(async () => fireEvent.click(buttonOf('Delete task')))
}
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const alerts = fakeAlerts()

describe('desfazer exclusão', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 23, 9, 0))
    localStorage.clear()
    localStorage.setItem(
      'tasks',
      JSON.stringify([
        { id: 'a', title: 'A' },
        {
          id: 'b',
          title: 'B',
          priority: 'high',
          pomodorosDone: 2,
          subtasks: [{ id: 's', title: 'Passo', done: true }],
        },
        { id: 'c', title: 'C' },
      ]),
    )
  })
  afterEach(() => vi.useRealTimers())

  it('Desfazer devolve a tarefa à mesma posição, com todos os campos', async () => {
    const { router } = renderApp('/', { alerts })
    const before = readSaved('tasks')
    await remove(router, 'b')
    expect(ids()).toEqual(['a', 'c'])
    expect(screen.getByText('Task deleted').closest('[role=status]')).not.toBeNull()
    fireEvent.click(buttonOf('Undo'))
    expect(readSaved('tasks')).toEqual(before)
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })

  it('o aviso fica até 8 segundos e depois some', async () => {
    const { router } = renderApp('/', { alerts })
    await remove(router, 'a')
    pass(7_900)
    expect(buttonOf('Undo')).toBeInTheDocument()
    pass(200)
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
    expect(ids()).toEqual(['b', 'c'])
  })

  it('outra exclusão troca o aviso e recomeça os 8 segundos', async () => {
    const { router } = renderApp('/', { alerts })
    await remove(router, 'a')
    pass(5_000)
    await remove(router, 'b')
    pass(5_000)
    fireEvent.click(buttonOf('Undo'))
    expect(ids()).toEqual(['b', 'c'])
  })

  it('o timer da tarefa volta pausado no tempo da exclusão', async () => {
    const { router } = renderApp('/task/b', { alerts })
    fireEvent.click(buttonOf('Start'))
    pass(10 * MIN)
    await remove(router, 'b')
    expect(screen.queryByRole('complementary')).toBeNull()
    pass(5_000)
    fireEvent.click(buttonOf('Undo'))
    expect(screen.getByRole('complementary')).toHaveTextContent('Focus paused')
    expect(screen.getByRole('timer')).toHaveTextContent('15:00')
  })

  it('devolver uma tarefa não tira do painel a que está rodando agora', async () => {
    const { router } = renderApp('/task/b', { alerts })
    fireEvent.click(buttonOf('Start'))
    await remove(router, 'b')
    await act(() => router.navigate('/task/a'))
    fireEvent.click(buttonOf('Start'))
    fireEvent.click(buttonOf('Undo'))
    await act(() => router.navigate('/'))
    expect(ids()).toEqual(['a', 'b', 'c'])
    expect(screen.getByRole('complementary')).toHaveTextContent('Focus now')
    expect(screen.getByRole('complementary').querySelector('h2')).toHaveTextContent('A')
  })
})
