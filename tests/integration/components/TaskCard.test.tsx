import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import TaskCard from '@/components/TaskCard'
import type { Task } from '@/tasks/model'
import type { ComponentProps } from 'react'
import { like } from '../../helpers/like'
import { render } from '../../helpers/render'

const HOUR = 60 * 60 * 1000
const CREATED_AT = new Date(2026, 0, 5, 9, 7).getTime()

const task = (extra = {}) => ({
  id: 't1',
  title: 'Revisar contrato',
  description: 'Ler a cláusula 4\nDepois ligar para o João',
  completed: false,
  createdAt: new Date(CREATED_AT).toISOString(),
  completedAt: null,
  priority: 'medium',
  subtasks: [],
  pomodorosEstimated: 1,
  pomodorosDone: 0,
  todaySince: null,
  ...extra,
})

type Handlers = Omit<ComponentProps<typeof TaskCard>, 'task' | 'now' | 'today'>

function renderCard(task: Task, now = CREATED_AT + HOUR, handlers = {}) {
  const props = { onToggle: vi.fn(), onToday: vi.fn(), ...handlers }
  const view = render(<TaskCard task={task} now={now} today="2026-01-05" {...like<Handlers>(props)} />, {
    wrapper: MemoryRouter,
  })
  return { ...view, ...props }
}

describe('TaskCard', () => {
  it('mostra o título', () => {
    renderCard(like(task()))
    expect(screen.getByText('Revisar contrato')).toBeInTheDocument()
  })

  it('mostra só título e informações: descrição, criação e exclusão ficam nos detalhes', () => {
    renderCard(like(task()))
    expect(screen.queryByText(/Ler a cláusula 4/)).toBeNull()
    expect(screen.queryByText(/^Created/)).toBeNull()
    expect(screen.queryByRole('button', { name: /Delete/ })).toBeNull()
  })

  it('junta as informações em uma linha, com minúscula depois da vírgula e o mês intacto', () => {
    renderCard(like(task({ dueDate: '2026-02-08', repeat: 'monthly' })), CREATED_AT, { progress: 'running' })
    expect(screen.getByRole('link')).toHaveTextContent('In progress, due Feb 8, every month')
  })

  it('mostra o selo "Pending for 2 days" com 49 horas', () => {
    renderCard(like(task()), CREATED_AT + 49 * HOUR)
    expect(screen.getByText('Pending for 2 days')).toBeInTheDocument()
  })

  it('esconde o selo com menos de 24 horas', () => {
    renderCard(like(task()), CREATED_AT + 23 * HOUR)
    expect(screen.queryByText(/Pending for/)).toBeNull()
  })

  it('esconde o selo quando a tarefa está concluída', () => {
    renderCard(like(task({ completed: true })), CREATED_AT + 49 * HOUR)
    expect(screen.queryByText(/Pending for/)).toBeNull()
  })

  it('mostra HTML do título como texto literal, sem criar elementos', () => {
    const { container } = renderCard(like(task({ title: '<img src=x onerror=alert(1)>' })))
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument()
    expect(container.querySelector('img')).toBeNull()
  })

  it('o círculo conclui a tarefa e não abre os detalhes', async () => {
    const { onToggle } = renderCard(like(task()))
    const circle = screen.getByRole('button', { name: 'Done: Revisar contrato' })
    expect(circle).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(circle)
    expect(onToggle).toHaveBeenCalledWith('t1')
  })

  it('o título leva aos detalhes e não conclui a tarefa', async () => {
    const { onToggle } = renderCard(like(task({ id: 'a/b' })))
    expect(screen.getByRole('link')).toHaveAttribute('href', '/task/a%2Fb')
    await userEvent.click(screen.getByText('Revisar contrato'))
    expect(onToggle).not.toHaveBeenCalled()
  })

  it.each([
    ['high', 'High priority'],
    ['medium', 'Medium priority'],
    ['low', 'Low priority'],
  ])('mostra a prioridade %s com cor própria e texto para leitor de tela', (priority, text) => {
    const { container } = renderCard(like(task({ priority })))
    expect(container.querySelector(`[data-priority="${priority}"]`)).toHaveAttribute('title', text)
    expect(screen.getByRole('link', { name: new RegExp(`^Revisar contrato.*${text}`) })).toBeInTheDocument()
  })
})
