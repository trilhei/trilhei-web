import { act, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { step, testGoal } from '../../helpers/testGoal'
import { renderApp } from '../../helpers/renderApp'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { readSaved } from '../../helpers/readSaved'
import type { Goal } from '@/goals/model'
import type { GoalPeriod } from '@/goals/model'

const alerts = fakeAlerts()
const open = (path: string, goals = [testGoal()]) => {
  localStorage.setItem('goals', JSON.stringify(goals))
  return renderApp(path, { alerts })
}
const buttonOf = (name: string) => screen.getByRole('button', { name })
const clickOn = (name: string) => fireEvent.click(buttonOf(name))
const typeIn = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const choose = (name: string) => fireEvent.click(screen.getByRole('radio', { name }))
const progress = () => screen.getByRole('progressbar', { name: 'Goal progress' })
const steps = () => readSaved('goals')[0].modules.flatMap((module) => module.steps)

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 29, 9, 0))
  localStorage.clear()
})
afterEach(() => vi.useRealTimers())

describe('lista de metas', () => {
  it('sem metas, convida a criar a primeira', () => {
    open('/goals', [])
    expect(screen.getByText(/No goals yet/)).toBeInTheDocument()
  })

  it('separa por período, e a que passou do prazo vai para "Not finished"', () => {
    const goal = (id: string, period: GoalPeriod, endDate: string) =>
      testGoal({ id, name: id, period, endDate, pace: null, modules: [] })
    open('/goals', [
      goal('Y', 'year', '2026-12-31'),
      goal('M', 'month', '2026-12-31'),
      goal('W', 'week', '2027-01-03'),
      goal('Old', 'month', '2026-11-30'),
      { ...goal('Done', 'month', '2026-11-30'), completedAt: '2026-11-20T12:00:00.000Z' },
    ])
    const regions = screen
      .getAllByRole('region')
      .map((r) => [r.querySelector('h2')!.textContent, within(r).getByRole('link').querySelector('span')!.textContent])
    expect(regions).toEqual([
      ['Not finished', 'Old'],
      ['Week', 'W'],
      ['Month', 'M'],
      ['Year', 'Y'],
    ])
    expect(screen.getByText('Completed (1)')).toBeInTheDocument()
  })

  it('meta sem etapas é concluída e reaberta pelo círculo. Com etapas, mostra o progresso', () => {
    open('/goals', [testGoal(), testGoal({ id: 'n', name: 'Notes', modules: [], pace: null })])
    expect(screen.getByRole('link', { name: /React course/ })).toHaveTextContent('0 of 3 steps')
    expect(screen.getByRole('link', { name: /React course/ })).toHaveTextContent('Ends around Dec 31')
    expect(screen.queryByRole('button', { name: 'Done: React course' })).toBeNull()
    clickOn('Done: Notes')
    expect(readSaved('goals')[1].completedAt).not.toBeNull()
    fireEvent.click(screen.getByText('Completed (1)'))
    clickOn('Done: Notes')
    expect(readSaved('goals')[1].completedAt).toBeNull()
  })
})

describe('nova meta', () => {
  it('cola um curso, confere a prévia, escolhe o próximo ano e cai na meta criada', async () => {
    open('/goals', [])
    clickOn('New goal')
    typeIn('Name', 'React course')
    choose('Year')
    expect(screen.getByRole('radio', { name: 'This year, until Dec 31' })).toBeChecked()
    choose('Next year, until Dec 31, 2027')
    expect(screen.queryByRole('group', { name: 'Steps per day' })).toBeNull()
    typeIn('Steps', '# Basics\nJSX\nProps\nState\n# Hooks\nuseState\nuseEffect\nuseMemo')
    expect(screen.getByText('2 modules, 6 steps')).toBeInTheDocument()
    expect(readSaved('goals')).toEqual([])
    await act(async () => clickOn('Save'))
    expect(screen.getByRole('heading', { level: 1, name: 'React course' })).toBeInTheDocument()
    expect(progress()).toHaveAttribute('aria-valuemax', '6')
    expect(screen.getByText('0 of 6 steps')).toBeInTheDocument()
    expect(readSaved('goals')[0]).toMatchObject({
      period: 'year',
      endDate: '2027-12-31',
      pace: { perDay: 1, days: [1, 2, 3, 4, 5] },
    })
    expect(readSaved('tasks').map(({ title }) => title)).toEqual(['JSX'])
  })

  it('sem nome ou com uma linha longa demais, diz o motivo e não grava', () => {
    open('/goals', [])
    clickOn('New goal')
    clickOn('Save')
    expect(screen.getByText('Enter a goal name.')).toBeInTheDocument()
    typeIn('Name', 'Course')
    typeIn('Steps', `A\n${'x'.repeat(201)}`)
    expect(screen.getByText('Line 2 is longer than 200 characters.')).toBeInTheDocument()
    clickOn('Save')
    expect(readSaved('goals')).toEqual([])
  })

  it('só com o nome, a meta fica sem ritmo. Cancelar não grava', async () => {
    open('/goals', [])
    clickOn('New goal')
    typeIn('Name', 'Old')
    clickOn('Cancel')
    expect(readSaved('goals')).toEqual([])
    clickOn('New goal')
    typeIn('Name', 'Organize my notes')
    await act(async () => clickOn('Save'))
    expect(readSaved('goals')[0]).toMatchObject({ name: 'Organize my notes', pace: null, modules: [] })
    expect(readSaved('tasks')).toEqual([])
  })

  it('sem nenhum dia escolhido, avisa que a meta fica sem ritmo', async () => {
    open('/goals', [])
    clickOn('New goal')
    typeIn('Name', 'Course')
    typeIn('Steps', 'A')
    for (const day of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']) fireEvent.click(screen.getByRole('checkbox', { name: day }))
    expect(screen.getByText('Steps will not go to Today by themselves.')).toBeInTheDocument()
    await act(async () => clickOn('Save'))
    expect(readSaved('goals')[0].pace).toBeNull()
  })
})

describe('detalhe da meta', () => {
  it('mostra ritmo, previsão e as datas de cada etapa', () => {
    open('/goals/m')
    expect(screen.getByText('1 step a day, Mon to Fri')).toBeInTheDocument()
    expect(screen.getByText('Ends around Dec 31, 3 steps this week')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Step done: JSX' }).closest('li')).toHaveTextContent('Today')
    expect(screen.getByRole('checkbox', { name: 'Step done: Props' }).closest('li')).toHaveTextContent('Wed, Dec 30')
  })

  it('previsão depois do período é mostrada, sem mudar o ritmo', () => {
    open('/goals/m', [testGoal({ endDate: '2026-12-30' })])
    expect(screen.getByText(/Ends around Dec 31, after Dec 30/)).toBeInTheDocument()
  })

  it('marcar a etapa aberta em Today conclui a tarefa, e desmarcar a reabre', () => {
    open('/goals/m')
    const jsx = () => screen.getByRole('checkbox', { name: 'Step done: JSX' })
    fireEvent.click(jsx())
    expect(readSaved('tasks')[0].completed).toBe(true)
    expect(progress()).toHaveAttribute('aria-valuenow', '1')
    expect(screen.getByText('1 of 2')).toBeInTheDocument()
    fireEvent.click(jsx())
    expect(readSaved('tasks')[0].completed).toBe(false)
    expect(steps()[0].doneDate).toBeNull()
  })

  it('marcar uma etapa sem tarefa guarda o dia na própria etapa', () => {
    open('/goals/m')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Step done: Props' }))
    expect(steps()[1].doneDate).toBe('2026-12-29')
    expect(readSaved('tasks')).toHaveLength(1)
  })

  it('o módulo com a próxima etapa abre sozinho e continua aberto quando ela termina', () => {
    const { unmount } = open('/goals/m')
    const module = (name: string) =>
      screen.getByText(name, { exact: false, selector: 'summary span' }).closest('details')
    expect([module('Basics')!.open, module('Hooks')!.open]).toEqual([true, false])
    for (const name of ['JSX', 'Props']) fireEvent.click(screen.getByRole('checkbox', { name: `Step done: ${name}` }))
    expect([module('Basics')!.open, module('Hooks')!.open]).toEqual([true, false])
    unmount()
    renderApp('/goals/m', { alerts })
    expect([module('Basics')!.open, module('Hooks')!.open]).toEqual([false, true])
  })

  it('Pause esconde a previsão, Resume a devolve, e One more step traz a próxima', () => {
    open('/goals/m')
    clickOn('Pause')
    expect(screen.queryByText(/Ends around/)).toBeNull()
    expect(screen.getByText('Paused')).toBeInTheDocument()
    clickOn('Resume')
    expect(screen.getByText(/Ends around/)).toBeInTheDocument()
    clickOn('One more step')
    expect(readSaved('tasks').map(({ title }) => title)).toEqual(['JSX', 'Props'])
    clickOn('One more step')
    expect(buttonOf('One more step')).toBeDisabled()
  })

  it('a última etapa oferece "Complete goal", e só o toque conclui', () => {
    open('/goals/m', [testGoal({ modules: [{ id: 'x', name: '', steps: [step('a', 'JSX')] }] })])
    expect(screen.queryByRole('button', { name: 'Complete goal' })).toBeNull()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Step done: JSX' }))
    expect(readSaved('goals')[0].completedAt).toBeNull()
    clickOn('Complete goal')
    expect(readSaved('goals')[0].completedAt).not.toBeNull()
    clickOn('Reopen goal')
    expect(readSaved('goals')[0].completedAt).toBeNull()
  })

  it('excluir oferece Undo e mantém a tarefa criada, sem o nome da meta', async () => {
    const { router } = open('/goals/m')
    await act(async () => clickOn('Delete goal'))
    expect(router.state.location.pathname).toBe('/goals')
    expect(readSaved('goals')).toEqual([])
    expect(readSaved('tasks')).toHaveLength(1)
    clickOn('Undo')
    expect(readSaved('goals')[0].name).toBe('React course')
  })

  it('a tarefa concluída antes do Undo aparece feita na meta devolvida', async () => {
    const { router } = open('/goals/m')
    await act(async () => clickOn('Delete goal'))
    await act(() => router.navigate('/'))
    clickOn('Done: JSX')
    clickOn('Undo')
    expect(steps()[0].doneDate).toBe('2026-12-29')
  })

  it('edita nome, período e ritmo. Salvar sem mudar não mexe no período nem no dia', () => {
    open('/goals/m', [testGoal({ endDate: '2026-11-30', period: 'month' })])
    expect(screen.getByText(/ended on Nov 30/)).toBeInTheDocument()
    clickOn('Edit goal')
    expect(screen.getByRole('radio', { name: 'Until Nov 30' })).toBeChecked()
    typeIn('Name', 'React')
    clickOn('Save')
    expect(readSaved('goals')[0]).toMatchObject({ name: 'React', endDate: '2026-11-30', lastDate: '2026-12-29' })
    clickOn('Edit goal')
    choose('Next month, until Jan 31, 2027')
    choose('2 steps')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Sun' }))
    clickOn('Save')
    expect(readSaved('goals')[0]).toMatchObject({
      endDate: '2027-01-31',
      pace: { perDay: 2, days: [0, 1, 2, 3, 4, 5] },
    })
    expect(readSaved('tasks')).toHaveLength(2)
  })

  it('meta que não existe leva de volta à lista', () => {
    open('/goals/nope')
    expect(screen.getByRole('heading', { name: 'Goal not found' })).toBeInTheDocument()
  })
})

describe('editar etapas', () => {
  const edit = (goals?: Goal[]) => {
    open('/goals/m', goals)
    clickOn('Edit steps')
  }

  it('renomeia etapa e módulo ao sair do campo, e vazio volta ao que era', () => {
    edit()
    const field = screen.getByLabelText('Step: JSX')
    fireEvent.change(field, { target: { value: 'JSX and TSX' } })
    fireEvent.blur(field)
    const module = screen.getByLabelText('Module: Basics')
    fireEvent.change(module, { target: { value: ' ' } })
    fireEvent.blur(module)
    expect(steps()[0].title).toBe('JSX and TSX')
    expect(readSaved('goals')[0].modules[0].name).toBe('Basics')
    expect(module).toHaveValue('Basics')
  })

  it('remove etapa e módulo, com Undo', () => {
    edit()
    clickOn('Delete step: Props')
    expect(steps().map(({ id }) => id)).toEqual(['a', 'c'])
    clickOn('Undo')
    expect(steps().map(({ id }) => id)).toEqual(['a', 'b', 'c'])
    clickOn('Delete module: Basics')
    expect(steps().map(({ id }) => id)).toEqual(['c'])
    clickOn('Undo')
    expect(steps()).toHaveLength(3)
  })

  it('muda a ordem dos módulos e acrescenta etapas com a prévia', () => {
    edit()
    expect(buttonOf('Move up: Basics')).toBeDisabled()
    clickOn('Move down: Basics')
    expect(readSaved('goals')[0].modules.map(({ name }) => name)).toEqual(['Hooks', 'Basics'])
    typeIn('New steps', '# Router\nLinks')
    expect(screen.getByText('1 module, 1 step')).toBeInTheDocument()
    clickOn('Add steps')
    expect(steps().map(({ title }) => title)).toEqual(['useState', 'JSX', 'Props', 'Links'])
    expect(screen.getByLabelText('New steps')).toHaveValue('')
  })
})
