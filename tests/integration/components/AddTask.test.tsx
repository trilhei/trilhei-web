import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../helpers/renderApp'
import { readSaved } from '../../helpers/readSaved'

const saved = () => readSaved('tasks')
const due = () => screen.getByLabelText('Due date')
const repeticao = () => screen.queryByLabelText('Repeat')
const change = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } })

function adicionar(title: string) {
  change(screen.getByLabelText('Task title'), title)
  fireEvent.submit(screen.getByLabelText('Task title').closest('form')!)
}

describe('formulário da tarefa nova', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 23, 9, 0))
    localStorage.clear()
    renderApp('/')
  })
  afterEach(() => vi.useRealTimers())

  it('vem com prazo hoje e repetição diária, e só o título basta', () => {
    expect(due()).toHaveValue('2026-12-23')
    expect(screen.getByText('Due today')).toBeInTheDocument()
    expect(repeticao()).toHaveDisplayValue('Every day')
    adicionar('Read')
    expect(saved()).toMatchObject([{ title: 'Read', dueDate: '2026-12-23', repeat: 'daily' }])
    expect(screen.getByRole('region', { name: 'Today' })).toHaveTextContent('Read')
  })

  it('usa os valores escolhidos e depois volta aos padrões', () => {
    change(due(), '2027-01-08')
    expect(screen.getByText('Due Jan 8, 2027')).toBeInTheDocument()
    change(repeticao()!, 'monthly')
    adicionar('Split the bills')
    expect(saved()).toMatchObject([{ dueDate: '2027-01-08', repeat: 'monthly', repeatDay: 8 }])
    expect(due()).toHaveValue('2026-12-23')
    expect(repeticao()).toHaveDisplayValue('Every day')
  })

  it('"Don\'t repeat" cria uma tarefa que não volta', () => {
    change(repeticao()!, '')
    adicionar('Buy a keyboard')
    expect(saved()).toMatchObject([{ dueDate: '2026-12-23', repeat: null }])
    fireEvent.click(screen.getByRole('button', { name: 'Done: Buy a keyboard' }))
    expect(saved()).toHaveLength(1)
  })

  it('sem prazo, esconde a repetição e a tarefa vai para Later', () => {
    change(due(), '')
    expect(screen.getByText('No due date')).toBeInTheDocument()
    expect(repeticao()).toBeNull()
    adicionar('Someday')
    expect(saved()).toMatchObject([{ dueDate: null, repeat: null }])
    expect(screen.getByRole('region', { name: 'Later' })).toHaveTextContent('Someday')
    expect(repeticao()).toHaveDisplayValue('Every day')
  })

  it('um prazo que já passou cria a tarefa em Today, atrasada', () => {
    change(due(), '2026-12-20')
    adicionar('Late')
    expect(screen.getByRole('region', { name: 'Today' })).toHaveTextContent('Overdue')
  })

  it('na virada do dia, o prazo não alterado acompanha, e o escolhido fica', () => {
    vi.setSystemTime(new Date(2026, 11, 23, 23, 59, 30))
    act(() => vi.advanceTimersByTime(60_000))
    expect(due()).toHaveValue('2026-12-24')
    change(due(), '2026-12-30')
    vi.setSystemTime(new Date(2026, 11, 24, 23, 59, 30))
    act(() => vi.advanceTimersByTime(60_000))
    expect(due()).toHaveValue('2026-12-30')
  })

  it('adicionar segundos depois da meia-noite já usa o dia novo', () => {
    vi.setSystemTime(new Date(2026, 11, 24, 0, 0, 5))
    adicionar('Night owl')
    expect(saved()[0].dueDate).toBe('2026-12-24')
  })
})

describe('rotina diária', () => {
  const abrir = (day: number, time = 9) => {
    vi.setSystemTime(new Date(2026, 11, day, time, 0))
    return renderApp('/')
  }

  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
  })
  afterEach(() => vi.useRealTimers())

  it('aberta há 3 dias continua uma só, atrasada, e concluí-la cria só a de amanhã', () => {
    let app = abrir(20)
    adicionar('Duolingo')
    app.unmount()
    app = abrir(23)
    expect(saved()).toHaveLength(1)
    expect(screen.getByRole('region', { name: 'Today' })).toHaveTextContent('Overdue')
    fireEvent.click(screen.getByRole('button', { name: 'Done: Duolingo' }))
    expect(saved().map(({ dueDate, completed }) => [dueDate, completed])).toEqual([
      ['2026-12-20', true],
      ['2026-12-24', false],
    ])
    expect(screen.getByRole('region', { name: 'Later' })).toHaveTextContent('Due Dec 24')
    app.unmount()
    abrir(24, 0)
    expect(screen.getByRole('region', { name: 'Today' })).toHaveTextContent('Due today')
    expect(screen.getByText('Completed (1)')).toBeInTheDocument()
  })
})
