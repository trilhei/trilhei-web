import { act, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { moverPeloTeclado, simularLayoutDeLista } from '../../helpers/dnd'
import { renderApp } from '../../helpers/renderApp'
import { readSaved } from '../../helpers/readSaved'

const section = (name: string) => screen.queryByRole('region', { name })
const titulos = (name: string) =>
  section(name)
    ? within(section(name)!)
        .queryAllByRole('listitem')
        .map((li) => li.querySelector('.font-medium')!.textContent)
    : []
const card = (title: string) => screen.getByText(title).closest('li')
const action = (title: string, name: string) => fireEvent.click(within(card(title)!).getByRole('button', { name }))
const save = (list: object[]) => localStorage.setItem('tasks', JSON.stringify(list))
const saved = () => readSaved('tasks')
const t = (title: string, extra?: object) => ({ id: title, title, ...extra })

describe('seção Hoje', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 23, 9, 0))
    localStorage.clear()
    save([t('A'), t('B'), t('C')])
  })
  afterEach(() => vi.useRealTimers())

  it('sem escolha, convida a escolher e mostra tudo em Depois', () => {
    renderApp('/')
    expect(section('Today')).toHaveTextContent('Drag a task here, or tap its sun, to do it today.')
    expect(titulos('Later')).toEqual(['A', 'B', 'C'])
  })

  it('"Do today" move para Hoje e grava o dia; "Move to Later" desfaz', () => {
    renderApp('/')
    action('B', 'Do today')
    expect(titulos('Today')).toEqual(['B'])
    expect(titulos('Later')).toEqual(['A', 'C'])
    expect(saved()[1].todaySince).toBe('2026-12-23')
    action('B', 'Move to Later')
    expect(titulos('Today')).toEqual([])
    expect(titulos('Later')).toEqual(['A', 'B', 'C'])
  })

  it('Hoje vem antes de Depois', () => {
    renderApp('/')
    expect(section('Today')!.compareDocumentPosition(section('Later')!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it('mostra o progresso só das tarefas de Hoje, sem limite nem contagem geral', () => {
    save(['A', 'B', 'C', 'D', 'E'].map((x) => t(x, { todaySince: x === 'E' ? null : '2026-12-23' })))
    renderApp('/')
    expect(section('Today')).toHaveTextContent('0 of 4 done')
    fireEvent.click(screen.getByRole('button', { name: 'Done: A' }))
    expect(section('Today')).toHaveTextContent('1 of 4 done')
    action('E', 'Do today')
    expect(section('Today')).toHaveTextContent('1 of 5 done')
    expect(screen.queryByText(/Busy day|completed$/)).toBeNull()
  })

  it('com tudo de Hoje concluído, mostra "All done for today"', () => {
    save([t('A', { todaySince: '2026-12-23' }), t('B')])
    renderApp('/')
    fireEvent.click(screen.getByRole('button', { name: 'Done: A' }))
    expect(section('Today')).toHaveTextContent('All done for today')
  })

  it('quando o dia vira com o app aberto, a tarefa continua em Hoje com "From yesterday"', () => {
    vi.setSystemTime(new Date(2026, 11, 23, 23, 58))
    renderApp('/')
    action('A', 'Do today')
    expect(within(card('A')!).queryByText('From yesterday')).toBeNull()
    act(() => vi.advanceTimersByTime(3 * 60_000))
    expect(titulos('Today')).toEqual(['A'])
    expect(within(card('A')!).getByText('From yesterday')).toBeInTheDocument()
  })

  it('em Hoje, o selo "Pending" não aparece junto', () => {
    save([t('A', { todaySince: '2026-12-20', createdAt: new Date(2026, 11, 1).toISOString() })])
    renderApp('/')
    expect(within(card('A')!).getByText('From 3 days ago')).toBeInTheDocument()
    expect(within(card('A')!).queryByText(/Pending/)).toBeNull()
  })

  it('com tudo concluído, não convida a escolher', () => {
    save([t('A', { completed: true })])
    renderApp('/')
    expect(section('Today')).toBeNull()
  })

  it('tarefa concluída não oferece "Do today"', () => {
    save([t('A', { completed: true, completedAt: new Date(2026, 11, 23, 8).toISOString() }), t('B')])
    renderApp('/')
    expect(within(card('A')!).queryByRole('button', { name: 'Do today' })).toBeNull()
  })
})

describe('arrastar dentro da seção', () => {
  beforeEach(() => {
    simularLayoutDeLista()
    localStorage.clear()
  })
  afterEach(() => vi.restoreAllMocks())

  it('reordena só a própria seção, mesmo com tarefas intercaladas', async () => {
    const today = { todaySince: '2026-12-23' }
    save([t('H1', today), t('D1'), t('H2', today), t('D2')])
    renderApp('/')
    await moverPeloTeclado(screen.getByRole('button', { name: 'Drag: H2' }), -1)
    expect(titulos('Today')).toEqual(['H2', 'H1'])
    expect(titulos('Later')).toEqual(['D1', 'D2'])
  })
})
