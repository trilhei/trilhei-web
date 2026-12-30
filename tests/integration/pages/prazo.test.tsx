import { act, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../helpers/renderApp'
import { readSaved } from '../../helpers/readSaved'

const save = (list: object[]) => localStorage.setItem('tasks', JSON.stringify(list))
const saved = () => readSaved('tasks')
const section = (name: string) => within(screen.getByRole('region', { name }))
const card = (title: string) => within(screen.getByText(title).closest('li')!)

describe('due', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 23, 9, 0))
    localStorage.clear()
  })
  afterEach(() => vi.useRealTimers())

  it('definir e tirar o prazo nos detalhes; a repetição só aparece com prazo', () => {
    save([{ id: 'a', title: 'A' }])
    renderApp('/task/a')
    expect(screen.queryByLabelText('Repeat')).toBeNull()
    fireEvent.change(screen.getByLabelText('Due date'), { target: { value: '2026-12-30' } })
    fireEvent.change(screen.getByLabelText('Repeat'), { target: { value: 'weekly' } })
    expect(saved()[0]).toMatchObject({ dueDate: '2026-12-30', repeat: 'weekly' })
    fireEvent.click(screen.getByRole('button', { name: 'Remove due date' }))
    expect(saved()[0]).toMatchObject({ dueDate: null, repeat: null })
  })

  it('o que vence hoje ou venceu entra em Hoje sozinho, pode ser adiado e não tem o selo "Pending"', () => {
    const createdAt = new Date(2026, 11, 1).toISOString()
    save([
      { id: 'a', title: 'A', dueDate: '2026-12-20', createdAt },
      { id: 'b', title: 'B', dueDate: '2026-12-23', createdAt },
      { id: 'c', title: 'C', dueDate: '2026-12-24', createdAt },
    ])
    renderApp('/')
    expect(section('Today').getByText('Overdue')).toBeInTheDocument()
    expect(section('Today').getByText('Due today')).toBeInTheDocument()
    expect(section('Later').getByText('Due Dec 24')).toBeInTheDocument()
    expect(screen.queryByText(/Pending/)).toBeNull()
    expect(card('A').getByRole('button', { name: 'Move to Later' })).toBeInTheDocument()
    expect(card('A').queryByRole('button', { name: 'Do today' })).toBeNull()
    expect(card('C').getByRole('button', { name: 'Do today' })).toBeInTheDocument()
  })

  it('com o app aberto na virada do dia, a tarefa entra em Hoje', () => {
    vi.setSystemTime(new Date(2026, 11, 23, 23, 58))
    save([{ id: 'c', title: 'C', dueDate: '2026-12-24' }])
    renderApp('/')
    expect(section('Later').getByText('C')).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(3 * 60_000))
    expect(section('Today').getByText('Due today')).toBeInTheDocument()
  })

  it('concluir uma semanal cria a próxima em Depois, e reabrir a remove', () => {
    save([{ id: 'a', title: 'Regar', dueDate: '2026-12-23', repeat: 'weekly' }])
    renderApp('/')
    fireEvent.click(screen.getByRole('button', { name: 'Done: Regar' }))
    expect(section('Later').getByText('Due Dec 30')).toBeInTheDocument()
    expect(section('Later').getByText('every week')).toBeInTheDocument()
    fireEvent.click(section('Today').getByRole('button', { name: 'Done: Regar' }))
    expect(screen.getAllByText('Regar')).toHaveLength(1)
  })

  it('concluídas de dias anteriores só montam os cards ao abrir, em grupos por dia', async () => {
    save([
      { id: 'v', title: 'Velha', completed: true, completedAt: new Date(2026, 11, 20, 9).toISOString() },
      { id: 'o', title: 'De ontem', completed: true, completedAt: new Date(2026, 11, 22, 9).toISOString() },
      { id: 'l', title: 'Sem data', completed: true },
      { id: 'h', title: 'De agora', completed: true, completedAt: new Date(2026, 11, 23, 8).toISOString() },
    ])
    renderApp('/')
    expect(screen.getByText('De agora')).toBeInTheDocument()
    expect(screen.queryByText('De ontem')).toBeNull()
    const recolhidas = screen.getByText('Completed (3)').closest('details')
    await act(async () => {
      recolhidas!.open = true
      await vi.advanceTimersByTimeAsync(10)
    })
    expect(section('Yesterday').getByText('De ontem')).toBeInTheDocument()
    expect(section('Sun, Dec 20').getByText('Velha')).toBeInTheDocument()
    expect(section('Earlier').getByText('Sem data')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Done: De ontem' }))
    expect(saved()[1].completed).toBe(false)
  })
})
