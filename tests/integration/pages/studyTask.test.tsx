import { act, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stepTaskId } from '@/goals/taskLink'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { testGoal } from '../../helpers/testGoal'
import { renderApp } from '../../helpers/renderApp'
import { readSaved } from '../../helpers/readSaved'

const TODAY = '2026-12-30'
const INVITATION = 'What do you remember? Name three things without looking'
const SUGGESTION = 'Stretch or walk a little. Leave the feeds for later.'
const buttonOf = (name: string) => screen.getByRole('button', { name })
const question = () => screen.queryByRole('group', { name: 'Review it again?' })
const choose = (name: string) => fireEvent.click(within(question()!).getByRole('button', { name }))
const savedTasks = () => readSaved('tasks')
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms))

function open(path: string, tasks: object[], otherData = {}) {
  localStorage.setItem('tasks', JSON.stringify(tasks))
  Object.entries(otherData).forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value)))
  return renderApp(path, { alerts: fakeAlerts() })
}
const networks = (extra?: object) => ({
  id: 'a',
  title: 'Redes',
  description: 'capítulo 2',
  study: true,
  todaySince: TODAY,
  ...extra,
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 30, 9))
  localStorage.clear()
})
afterEach(() => vi.useRealTimers())

describe('Study task e o convite para lembrar', () => {
  it('ligada nos detalhes, convida a lembrar no fim do foco e troca pela sugestão ao iniciar a pausa', () => {
    open('/task/a', [{ id: 'a', title: 'Redes' }])
    const box = screen.getByRole('checkbox', { name: 'Study task' })
    expect(box).not.toBeChecked()
    fireEvent.click(box)
    expect(savedTasks()[0].study).toBe(true)
    fireEvent.click(buttonOf('Skip to break'))
    expect(screen.getByText(INVITATION)).toBeInTheDocument()
    fireEvent.click(buttonOf('Start'))
    expect(screen.queryByText(INVITATION)).toBeNull()
    expect(screen.getByText(SUGGESTION)).toBeInTheDocument()
  })

  it('desligada, mostra só a sugestão de descanso', () => {
    open('/task/a', [{ id: 'a', title: 'Redes' }])
    fireEvent.click(buttonOf('Skip to break'))
    expect(screen.queryByText(INVITATION)).toBeNull()
    expect(screen.getByText(SUGGESTION)).toBeInTheDocument()
  })
})

describe('Review it again?', () => {
  it('ao concluir, sugere amanhã, cria a revisão e a leva para Today no dia', () => {
    open('/', [networks()])
    fireEvent.click(buttonOf('Done: Redes'))
    expect(
      within(question()!)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Tomorrow', 'In 3 days', 'No review'])
    choose('Tomorrow')
    expect(question()).toBeNull()
    expect(screen.getByText('Review set for tomorrow')).toBeInTheDocument()
    expect(savedTasks()[1]).toMatchObject({
      title: 'Review: Redes',
      description: 'capítulo 2',
      dueDate: '2026-12-31',
      repeat: null,
      study: true,
      reviewDays: 1,
    })
    vi.setSystemTime(new Date(2026, 11, 31, 9))
    pass(60_000)
    expect(within(screen.getByRole('region', { name: 'Today' })).getByText('Review: Redes')).toBeInTheDocument()
  })

  it('em sequência, cria revisões para 1, 3, 7, 15, 30 e 60 dias e então para', () => {
    open('/', [networks()])
    fireEvent.click(buttonOf('Done: Redes'))
    for (const name of ['Tomorrow', 'In 3 days', 'In 7 days', 'In 15 days', 'In 30 days', 'In 60 days']) {
      expect(within(question()!).getAllByRole('button')[0]).toHaveTextContent(name)
      choose(name)
      const { id, dueDate } = savedTasks().at(-1)!
      vi.setSystemTime(new Date(`${dueDate}T09:00:00`))
      pass(60_000)
      fireEvent.click(
        within(document.querySelector(`[href="/task/${id}"]`)!.closest('li')!).getByRole('button', { name: /^Done:/ }),
      )
    }
    expect(question()).toBeNull()
    expect(savedTasks().map(({ reviewDays }) => reviewDays)).toEqual([null, 1, 3, 7, 15, 30, 60])
    expect(
      new Set(
        savedTasks()
          .slice(1)
          .map(({ title }) => title),
      ),
    ).toEqual(new Set(['Review: Redes']))
  })

  it('"Tomorrow" em uma revisão recomeça a sequência', () => {
    open('/', [networks({ title: 'Review: Redes', reviewDays: 7 })])
    fireEvent.click(buttonOf('Done: Review: Redes'))
    expect(
      within(question()!)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['In 15 days', 'Tomorrow', 'In 30 days', 'No review'])
    choose('Tomorrow')
    expect(savedTasks()[1]).toMatchObject({ title: 'Review: Redes', reviewDays: 1, dueDate: '2026-12-31' })
  })

  it('Undo remove a revisão, e a oferta some em 8 segundos', () => {
    open('/', [networks()])
    fireEvent.click(buttonOf('Done: Redes'))
    choose('In 3 days')
    expect(screen.getByText('Review set for Jan 2, 2027')).toBeInTheDocument()
    pass(7_900)
    fireEvent.click(buttonOf('Undo'))
    expect(savedTasks()).toHaveLength(1)
    expect(savedTasks()[0].completed).toBe(true)
    fireEvent.click(buttonOf('Done: Redes'))
    fireEvent.click(buttonOf('Done: Redes'))
    choose('Tomorrow')
    pass(8_100)
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
    expect(savedTasks()).toHaveLength(2)
  })

  it('espera sem tempo, e some sem criar nada com "No review" ou com um toque fora', () => {
    open('/', [networks(), networks({ id: 'b', title: 'Banco' })])
    fireEvent.click(buttonOf('Done: Redes'))
    pass(60_000)
    expect(question()).not.toBeNull()
    fireEvent.click(screen.getByRole('heading', { level: 1 }))
    expect(question()).toBeNull()
    fireEvent.click(buttonOf('Done: Banco'))
    choose('No review')
    expect(question()).toBeNull()
    expect(savedTasks()).toHaveLength(2)
  })

  it('concluir outra tarefa de estudo troca a pergunta, e a comum só a fecha', () => {
    open('/', [networks(), networks({ id: 'b', title: 'Banco' }), networks({ id: 'c', title: 'Louça', study: false })])
    fireEvent.click(buttonOf('Done: Redes'))
    fireEvent.click(buttonOf('Done: Banco'))
    choose('Tomorrow')
    expect(savedTasks().at(-1)!.title).toBe('Review: Banco')
    fireEvent.click(buttonOf('Done: Louça'))
    expect(question()).toBeNull()
  })

  it('reabrir a tarefa mantém a revisão criada', () => {
    open('/', [networks()])
    fireEvent.click(buttonOf('Done: Redes'))
    choose('Tomorrow')
    fireEvent.click(buttonOf('Done: Redes'))
    expect(question()).toBeNull()
    expect(savedTasks().map(({ title, completed }) => [title, completed])).toEqual([
      ['Redes', false],
      ['Review: Redes', false],
    ])
  })

  it('também pergunta quando a conclusão vem do painel do foco', () => {
    open('/', [networks()], {
      pomodoro: {
        active: 'a',
        byTask: {
          a: { period: 'focus', running: false, endsAt: null, remainingMs: 60_000, completedFocuses: 0, minutes: 25 },
        },
      },
    })
    fireEvent.click(buttonOf('Complete task'))
    expect(question()).not.toBeNull()
  })

  it('também pergunta quando a etapa é marcada na tela da meta', () => {
    const goal = testGoal()
    const step = goal.modules[0].steps[0]
    const task = networks({ id: stepTaskId(step.id), title: step.title, stepId: step.id })
    open(`/goals/${goal.id}`, [task], { goals: [goal] })
    fireEvent.click(screen.getByRole('checkbox', { name: `Step done: ${step.title}` }))
    choose('Tomorrow')
    expect(savedTasks().find(({ title }) => title === `Review: ${step.title}`)).toMatchObject({
      stepId: null,
      reviewDays: 1,
    })
  })
})
