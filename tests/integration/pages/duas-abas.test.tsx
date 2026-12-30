import { like } from '../../helpers/like'
import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startTimer, emptyTimers } from '@/pomodoro/timers'
import { renderApp } from '../../helpers/renderApp'
import { alertasFalsos } from '../../helpers/alertas'
import { readSaved } from '../../helpers/readSaved'

const task = (id: string, extra = {}) => ({ id, title: `Tarefa ${id}`, ...extra })
const alerts = alertasFalsos()

function outraAbaGrava(key: string, value: unknown) {
  const text = typeof value === 'string' || value === null ? value : JSON.stringify(value)
  if (text === null) localStorage.removeItem(key)
  else localStorage.setItem(key, text)
  act(() => {
    window.dispatchEvent(new StorageEvent('storage', { key: key, newValue: text, storageArea: localStorage }))
  })
}

describe('duas abas', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('tasks', JSON.stringify([task('A')]))
  })
  afterEach(() => vi.restoreAllMocks())

  it('a tarefa criada em outra aba aparece, e a próxima gravação não a apaga', () => {
    renderApp('/', { alerts })
    outraAbaGrava('tasks', [task('A'), task('B')])
    fireEvent.click(screen.getByRole('button', { name: 'Done: Tarefa B' }))
    expect(readSaved('tasks').map((t) => [t.id, t.completed])).toEqual([
      ['A', false],
      ['B', true],
    ])
  })

  it('o timer iniciado em outra aba aparece no painel', () => {
    renderApp('/', { alerts })
    outraAbaGrava('pomodoro', startTimer(emptyTimers(), 'A', Date.now()))
    expect(screen.getByRole('complementary', { name: 'In progress' })).toHaveTextContent('Tarefa A')
  })

  it.each([
    ['texto quebrado', '{x'],
    ['objeto no lugar da lista', { a: 1 }],
    ['chave apagada', null],
  ])('ignora valor inválido de outra aba: %s', (_, value) => {
    renderApp('/', { alerts })
    outraAbaGrava('tasks', value)
    expect(screen.getByText('Tarefa A')).toBeInTheDocument()
    expect(localStorage.getItem('tasks_backup')).toBeNull()
  })

  it('receber da outra aba não muda o texto salvo, então as abas não ficam respondendo uma à outra', () => {
    renderApp('/', { alerts })
    const salvo = readSaved('tasks')
    outraAbaGrava('tasks', [...salvo, { ...salvo[0], id: 'B' }])
    const recebido = localStorage.getItem('tasks')
    outraAbaGrava('tasks', recebido!)
    expect(localStorage.getItem('tasks')).toBe(recebido)
  })

  it('ao fechar o app, para de ouvir a outra aba', () => {
    const listen = vi.spyOn(window, 'addEventListener')
    const stop = vi.spyOn(window, 'removeEventListener')
    const { unmount } = renderApp('/', { alerts })
    unmount()
    const count = (espia: { mock: { calls: unknown[][] } }) =>
      espia.mock.calls.filter(([type]) => type === 'storage').length
    expect(count(listen)).toBeGreaterThan(0)
    expect(count(stop)).toBe(count(listen))
  })
})

describe('falha ao salvar', () => {
  it('avisa enquanto não consegue gravar e tira o aviso quando volta a gravar', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    let cheio = false
    const data = new Map([['tasks', JSON.stringify([task('A')])]])
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (cheio) throw new Error('QuotaExceeded')
        data.set(key, value)
      },
    }
    renderApp('/', { alerts, storage: like(storage) })
    expect(screen.queryByRole('alert')).toBeNull()
    cheio = true
    fireEvent.click(screen.getByRole('button', { name: 'Done: Tarefa A' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Your last change was not saved')
    cheio = false
    fireEvent.click(screen.getByRole('button', { name: 'Done: Tarefa A' }))
    expect(screen.queryByRole('alert')).toBeNull()
    vi.restoreAllMocks()
  })
})
