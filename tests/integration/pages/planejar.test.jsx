import { act, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../helpers/renderApp'

const HOJE = '2026-12-23'
const section = (name) => screen.queryByRole('region', { name })
const titulos = (nome) =>
  section(nome)
    ? within(section(nome))
        .queryAllByRole('listitem')
        .map((li) => li.querySelector('.font-medium').textContent)
    : []
const action = (titulo, name) =>
  fireEvent.click(
    within(screen.getByRole('button', { name: `Drag: ${titulo}` }).closest('li')).getByRole('button', { name }),
  )
const notice = () => screen.queryByText('Moved to tomorrow')
const salvas = () => JSON.parse(localStorage.getItem('tasks'))

describe('planejar pelos botões', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 23, 9, 0))
    localStorage.clear()
    localStorage.setItem(
      'tasks',
      JSON.stringify([
        { id: 'a', title: 'A', dueDate: '2026-12-20', repeat: 'semanal' },
        { id: 'b', title: 'B', todaySince: HOJE },
        { id: 'c', title: 'C' },
      ]),
    )
  })
  afterEach(() => vi.useRealTimers())

  it('adiar a que vence muda o prazo para amanhã, avisa, e Undo devolve tudo', () => {
    renderApp('/')
    const before = salvas()
    action('A', 'Move to Later')
    expect(titulos('Later')).toEqual(['A', 'C'])
    expect(salvas()[0]).toMatchObject({ dueDate: '2026-12-24', repeatWeekday: 0 })
    expect(notice()).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(salvas()).toEqual(before)
    expect(titulos('Today')).toEqual(['A', 'B'])
    expect(notice()).toBeNull()
  })

  it('o aviso some depois de 8 segundos, e o prazo novo fica', () => {
    renderApp('/')
    action('A', 'Move to Later')
    act(() => vi.advanceTimersByTime(7_900))
    expect(notice()).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(200))
    expect(notice()).toBeNull()
    expect(salvas()[0].dueDate).toBe('2026-12-24')
  })

  it('tirar de Today uma tarefa sem prazo não mostra aviso', () => {
    renderApp('/')
    action('B', 'Move to Later')
    expect(titulos('Today')).toEqual(['A'])
    expect(notice()).toBeNull()
  })

  it('o timer continua rodando quando a tarefa muda de seção', () => {
    const app = renderApp('/task/a')
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    app.unmount()
    renderApp('/')
    act(() => vi.advanceTimersByTime(60_000))
    action('A', 'Move to Later')
    act(() => vi.advanceTimersByTime(60_000))
    expect(within(section('Later')).getByText('In progress')).toBeInTheDocument()
    expect(screen.getByRole('timer')).toHaveTextContent('23:00')
  })
})
