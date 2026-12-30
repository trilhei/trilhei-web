import { act, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { testGoal } from '../../helpers/testGoal'
import { renderApp } from '../../helpers/renderApp'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { readSaved } from '../../helpers/readSaved'
import type { Goal } from '@/goals/model'

const ONE_DAY = 24 * 60 * 60 * 1000
const alerts = fakeAlerts()
const write = (goals: Partial<Goal>[]) => localStorage.setItem('goals', JSON.stringify(goals))
const open = (path = '/') => renderApp(path, { alerts })
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const section = (name: string) => screen.queryByRole('region', { name })
const titles = (name: string) =>
  section(name)
    ? within(section(name)!)
        .getAllByRole('link')
        .map((link) => link.querySelector('span')!.textContent)
    : []

describe('etapa do dia em Today', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 29, 9, 0))
    localStorage.clear()
    write([testGoal()])
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('abre com uma etapa só, com o nome da meta, e abrir de novo não a repete', () => {
    open().unmount()
    open()
    expect(titles('Today')).toEqual(['JSX'])
    expect(within(section('Today')!).getByRole('link')).toHaveTextContent('React course')
    expect(readSaved('tasks').map(({ id }) => id)).toEqual(['step-a'])
    expect(readSaved('goals')[0].lastDate).toBe('2026-12-29')
  })

  it('sem concluir, amanhã continua uma. Concluída, amanhã vem a próxima, sem recarregar', () => {
    open()
    pass(ONE_DAY)
    expect(titles('Today')).toEqual(['JSX'])
    fireEvent.click(screen.getByRole('button', { name: 'Done: JSX' }))
    expect(readSaved('goals')[0].modules[0].steps[0].doneDate).toBe('2026-12-30')
    expect(titles('Today')).toEqual(['JSX'])
    pass(ONE_DAY)
    expect(titles('Today')).toEqual(['Props'])
  })

  it('levada para Later, só volta no próximo dia do ritmo', () => {
    const { unmount } = open()
    fireEvent.click(screen.getByRole('button', { name: 'Move to Later' }))
    unmount()
    open()
    expect(titles('Later')).toEqual(['JSX'])
    pass(ONE_DAY)
    expect(titles('Today')).toEqual(['JSX'])
  })

  it('no sábado nada entra, e semanas sem abrir trazem só uma etapa', () => {
    vi.setSystemTime(new Date(2027, 0, 2, 9, 0))
    open().unmount()
    expect(readSaved('tasks')).toEqual([])
    vi.setSystemTime(new Date(2027, 0, 25, 9, 0))
    open()
    expect(titles('Today')).toEqual(['JSX'])
  })

  it('a outra aba com a mesma etapa não a duplica', () => {
    open()
    for (const key of ['tasks', 'goals']) {
      const newValue = localStorage.getItem(key)
      act(() => {
        window.dispatchEvent(new StorageEvent('storage', { key: key, newValue, storageArea: localStorage }))
      })
    }
    expect(titles('Today')).toEqual(['JSX'])
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'goals', newValue: '{"a":1}', storageArea: localStorage }),
      )
    })
    expect(readSaved('goals')).toHaveLength(1)
  })

  it('se as metas não couberem no navegador, mostra o mesmo aviso das tarefas', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === 'goals') throw new Error('QuotaExceeded')
      return original.call(this, key, value)
    })
    open()
    expect(screen.getByRole('alert')).toHaveTextContent('Your last change was not saved')
  })

  it('metas corrompidas não mudam as tarefas, e a tela das metas avisa', () => {
    localStorage.setItem('goals', '{quebrado')
    localStorage.setItem('tasks', JSON.stringify([{ id: 't', title: 'Read' }]))
    open('/goals')
    expect(screen.getByText(/Your goals could not be opened/)).toBeInTheDocument()
    expect(localStorage.getItem('goals_backup')).toBe('{quebrado')
    expect(readSaved('tasks').map(({ title }) => title)).toEqual(['Read'])
  })
})
