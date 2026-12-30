import { act, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { step, testGoal } from '../../helpers/testGoal'
import { renderApp } from '../../helpers/renderApp'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import type { Goal } from '@/goals/model'

const alerts = fakeAlerts()
const open = (goals: Partial<Goal>[]) => {
  localStorage.setItem('goals', JSON.stringify(goals))
  return renderApp('/goals/calendar', { alerts })
}
const day = (name: string) => screen.getByRole('button', { name })
const ofDay = () =>
  within(screen.getByRole('region', { name: /, / }))
    .getAllByRole('listitem')
    .map((item) => item.textContent)
const pressKey = (key: string) => fireEvent.keyDown(document.activeElement!, { key })
const goals = () => [
  testGoal({
    modules: [{ id: 'x', name: '', steps: [step('a', 'JSX', '2026-12-28'), step('b', 'Props'), step('c', 'State')] }],
  }),
  testGoal({ id: 'n', name: 'Docker', modules: [{ id: 'z', name: '', steps: [step('d', 'Images')] }] }),
]

describe('calendário das metas', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 29, 9, 0))
    localStorage.clear()
  })
  afterEach(() => vi.useRealTimers())

  it('abre no mês de hoje, com o dia de hoje escolhido e as etapas de todas as metas', () => {
    open(goals())
    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeInTheDocument()
    expect(day('Tue, Dec 29, 2 planned')).toHaveAttribute('aria-current', 'date')
    expect(day('Tue, Dec 29, 2 planned')).toHaveAttribute('aria-pressed', 'true')
    expect(ofDay()).toEqual(['PropsReact course, planned', 'ImagesDocker, planned'])
  })

  it('escolher outro dia lista o que foi feito nele, ou diz que não há nada', () => {
    open(goals())
    fireEvent.click(day('Mon, Dec 28, 1 done'))
    expect(ofDay()).toEqual(['JSXReact course, done'])
    fireEvent.click(day('Sun, Dec 27'))
    expect(screen.getByText('No steps on this day.')).toBeInTheDocument()
  })

  it('as setas mudam de mês, e o dia escolhido acompanha', () => {
    open(goals())
    fireEvent.click(day('Next month'))
    expect(screen.getByRole('heading', { name: 'January 2027' })).toBeInTheDocument()
    expect(day('Fri, Jan 1')).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(day('Previous month'))
    expect(day('Tue, Dec 29, 2 planned')).toHaveAttribute('aria-pressed', 'true')
  })

  it('pelo teclado, anda por dia, semana e mês, e só um dia recebe o Tab', () => {
    open(goals())
    act(() => day('Tue, Dec 29, 2 planned').focus())
    pressKey('ArrowRight')
    expect(day('Wed, Dec 30, 1 planned')).toHaveFocus()
    pressKey('ArrowDown')
    expect(day('Wed, Jan 6')).toHaveFocus()
    pressKey('ArrowUp')
    pressKey('ArrowLeft')
    pressKey('Home')
    expect(day('Mon, Dec 28, 1 done')).toHaveFocus()
    pressKey('End')
    expect(day('Sun, Jan 3')).toHaveFocus()
    pressKey('PageUp')
    expect(day('Thu, Dec 3')).toHaveFocus()
    pressKey('PageDown')
    expect(day('Sun, Jan 3')).toHaveFocus()
    expect(screen.getAllByRole('button').filter((b) => b.closest('table') && b.tabIndex === 0)).toHaveLength(1)
  })

  it('mudar de um mês longo para um curto usa o último dia', () => {
    vi.setSystemTime(new Date(2027, 0, 31, 9, 0))
    open(goals())
    act(() => screen.getByRole('button', { pressed: true }).focus())
    pressKey('PageDown')
    expect(day('Sun, Feb 28')).toHaveFocus()
  })

  it('a tela das metas leva ao calendário quando existe alguma etapa', async () => {
    localStorage.setItem('goals', JSON.stringify([testGoal({ modules: [] })]))
    const { unmount } = renderApp('/goals', { alerts })
    expect(screen.queryByRole('link', { name: 'Calendar' })).toBeNull()
    unmount()
    localStorage.setItem('goals', JSON.stringify(goals()))
    const { router } = renderApp('/goals', { alerts })
    await act(async () => fireEvent.click(screen.getByRole('link', { name: 'Calendar' })))
    expect(router.state.location.pathname).toBe('/goals/calendar')
  })
})
