import { act, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../helpers/renderApp'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { readSaved } from '../../helpers/readSaved'

const MIN = 60_000
const panel = () => screen.queryByRole('complementary', { name: 'In progress' })
const inPanel = () => within(panel()!)
const buttonOf = (name: string) => screen.getByRole('button', { name })
const alerts = fakeAlerts()

async function startAndGoBack() {
  const app = renderApp('/task/a', { alerts })
  fireEvent.click(buttonOf('Start'))
  await act(() => app.router.navigate('/'))
  return app
}

describe('painel In progress', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 23, 9, 0))
    localStorage.clear()
    localStorage.setItem(
      'tasks',
      JSON.stringify([
        {
          id: 'a',
          title: 'Tarefa A',
          subtasks: [
            { id: '1', title: 'Rascunho', done: true },
            { id: '2', title: 'Revisão' },
          ],
        },
        { id: 'b', title: 'Tarefa B' },
      ]),
    )
  })

  afterEach(() => vi.useRealTimers())

  it('não aparece sem tarefa em andamento', () => {
    renderApp('/', { alerts })
    expect(panel()).toBeNull()
  })

  it('a etapa atual é o destaque, com a tarefa, a posição e o tempo como apoio', async () => {
    await startAndGoBack()
    act(() => vi.advanceTimersByTime(MIN))
    expect(inPanel().getByText('Tarefa A')).toBeInTheDocument()
    expect(inPanel().getByText('Focus now')).toBeInTheDocument()
    expect(inPanel().getByRole('heading', { name: 'Revisão' })).toBeInTheDocument()
    expect(inPanel().getByText('Step 2 of 2')).toBeInTheDocument()
    expect(inPanel().getByRole('timer')).toHaveTextContent('24:00')
  })

  it('Pausar congela o tempo e Continuar retoma', async () => {
    await startAndGoBack()
    act(() => vi.advanceTimersByTime(MIN))
    fireEvent.click(buttonOf('Pause'))
    act(() => vi.advanceTimersByTime(5 * MIN))
    expect(inPanel().getByRole('timer')).toHaveTextContent('24:00')
    expect(inPanel().getByText('Focus paused')).toBeInTheDocument()
    fireEvent.click(buttonOf('Resume'))
    act(() => vi.advanceTimersByTime(MIN))
    expect(inPanel().getByRole('timer')).toHaveTextContent('23:00')
  })

  it('clicar no título abre os detalhes da tarefa', async () => {
    const { router } = await startAndGoBack()
    await act(async () => fireEvent.click(inPanel().getByRole('link', { name: 'Tarefa A' })))
    expect(router.state.location.pathname).toBe('/task/a')
  })

  it('sem etapas, o destaque é o título da tarefa, uma vez só', async () => {
    const app = renderApp('/task/b', { alerts })
    fireEvent.click(buttonOf('Start'))
    await act(() => app.router.navigate('/'))
    expect(inPanel().getByRole('heading', { name: 'Tarefa B' })).toBeInTheDocument()
    expect(inPanel().getAllByText('Tarefa B')).toHaveLength(1)
    expect(inPanel().queryByText(/^Step/)).toBeNull()
  })

  it('só o card da tarefa em andamento é destacado', async () => {
    await startAndGoBack()
    const [a, b] = screen.getAllByRole('listitem')
    expect(within(a).getByText('In progress')).toBeInTheDocument()
    expect(within(b).queryByText('In progress')).toBeNull()
    fireEvent.click(buttonOf('Pause'))
    expect(within(a).getByText('Paused')).toBeInTheDocument()
  })

  it('no fim do foco o painel mostra a pausa esperando o Iniciar', async () => {
    await startAndGoBack()
    act(() => vi.advanceTimersByTime(25 * MIN + 1_000))
    expect(inPanel().getByText('Short break')).toBeInTheDocument()
    expect(inPanel().getByRole('button', { name: 'Start' })).toBeInTheDocument()
  })

  it('Complete step marca a etapa atual e mantém o timer; na última, oferece Complete task', async () => {
    localStorage.setItem(
      'tasks',
      JSON.stringify([
        {
          id: 'a',
          title: 'Tarefa A',
          subtasks: [
            { id: '1', title: 'Rascunho' },
            { id: '2', title: 'Revisão' },
          ],
        },
      ]),
    )
    await startAndGoBack()
    act(() => vi.advanceTimersByTime(MIN))
    fireEvent.click(buttonOf('Complete step'))
    expect(inPanel().getByRole('heading', { name: 'Revisão' })).toBeInTheDocument()
    expect(inPanel().getByRole('timer')).toHaveTextContent('24:00')
    expect(buttonOf('Pause')).toBeInTheDocument()

    fireEvent.click(buttonOf('Complete step'))
    expect(inPanel().getByText('Steps completed')).toBeInTheDocument()
    expect(readSaved('tasks')[0]).toMatchObject({ completed: false })
    fireEvent.click(buttonOf('Complete task'))
    expect(panel()).toBeNull()
    expect(readSaved('tasks')[0]).toMatchObject({
      completed: true,
      subtasks: [{ done: true }, { done: true }],
    })
  })

  it('tarefa sem etapas oferece direto Complete task', async () => {
    const app = renderApp('/task/b', { alerts })
    fireEvent.click(buttonOf('Start'))
    await act(() => app.router.navigate('/'))
    expect(buttonOf('Complete task')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Complete step' })).toBeNull()
  })
})
