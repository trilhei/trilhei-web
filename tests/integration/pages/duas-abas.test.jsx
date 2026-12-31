import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { iniciarTimer, timersVazios } from '@/pomodoro/timers'
import { renderApp } from '../../helpers/renderApp'
import { alertasFalsos } from '../../helpers/alertas'

const tarefa = (id, extra = {}) => ({ id, title: `Tarefa ${id}`, ...extra })
const alertas = alertasFalsos()

function outraAbaGrava(key, value) {
  const texto = typeof value === 'string' || value === null ? value : JSON.stringify(value)
  if (texto === null) localStorage.removeItem(key)
  else localStorage.setItem(key, texto)
  act(() => {
    window.dispatchEvent(new StorageEvent('storage', { key: key, newValue: texto, storageArea: localStorage }))
  })
}

describe('duas abas', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('tasks', JSON.stringify([tarefa('A')]))
  })
  afterEach(() => vi.restoreAllMocks())

  it('a tarefa criada em outra aba aparece, e a próxima gravação não a apaga', () => {
    renderApp('/', { alertas })
    outraAbaGrava('tasks', [tarefa('A'), tarefa('B')])
    fireEvent.click(screen.getByRole('button', { name: 'Done: Tarefa B' }))
    expect(JSON.parse(localStorage.getItem('tasks')).map((t) => [t.id, t.iscompleted])).toEqual([
      ['A', false],
      ['B', true],
    ])
  })

  it('o timer iniciado em outra aba aparece no painel', () => {
    renderApp('/', { alertas })
    outraAbaGrava('pomodoro', iniciarTimer(timersVazios(), 'A', Date.now()))
    expect(screen.getByRole('complementary', { name: 'In progress' })).toHaveTextContent('Tarefa A')
  })

  it.each([
    ['texto quebrado', '{x'],
    ['objeto no lugar da lista', { a: 1 }],
    ['chave apagada', null],
  ])('ignora valor inválido de outra aba: %s', (_, value) => {
    renderApp('/', { alertas })
    outraAbaGrava('tasks', value)
    expect(screen.getByText('Tarefa A')).toBeInTheDocument()
    expect(localStorage.getItem('tasks_backup')).toBeNull()
  })

  it('receber da outra aba não muda o texto salvo, então as abas não ficam respondendo uma à outra', () => {
    renderApp('/', { alertas })
    const salvo = JSON.parse(localStorage.getItem('tasks'))
    outraAbaGrava('tasks', [...salvo, { ...salvo[0], id: 'B' }])
    const recebido = localStorage.getItem('tasks')
    outraAbaGrava('tasks', recebido)
    expect(localStorage.getItem('tasks')).toBe(recebido)
  })

  it('ao fechar o app, para de ouvir a outra aba', () => {
    const listen = vi.spyOn(window, 'addEventListener')
    const parar = vi.spyOn(window, 'removeEventListener')
    const { unmount } = renderApp('/', { alertas })
    unmount()
    const contar = (espia) => espia.mock.calls.filter(([tipo]) => tipo === 'storage').length
    expect(contar(listen)).toBeGreaterThan(0)
    expect(contar(parar)).toBe(contar(listen))
  })
})

describe('falha ao salvar', () => {
  it('avisa enquanto não consegue gravar e tira o aviso quando volta a gravar', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    let cheio = false
    const dados = new Map([['tasks', JSON.stringify([tarefa('A')])]])
    const storage = {
      getItem: (key) => dados.get(key) ?? null,
      setItem: (key, value) => {
        if (cheio) throw new Error('QuotaExceeded')
        dados.set(key, value)
      },
    }
    renderApp('/', { alertas, storage })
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
