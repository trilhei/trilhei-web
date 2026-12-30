import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { renderApp } from '../../helpers/renderApp'

const buttonOf = (name: string) => screen.getByRole('button', { name })
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms))

function open(extra?: object) {
  localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'Ler', focusMinutes: 5, ...extra }]))
  const alerts = fakeAlerts()
  renderApp('/task/a', { alerts })
  return alerts
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 30, 9))
  localStorage.clear()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('mensagem da sessão', () => {
  it('acompanha o foco e troca na pausa, sem mudar com ela rodando', () => {
    open()
    const message = screen.getByText('Keep your phone out of reach')
    expect(message).toHaveAttribute('aria-live', 'polite')
    fireEvent.click(buttonOf('Start'))
    expect(message).toHaveTextContent('Keep your phone out of reach')
    fireEvent.click(buttonOf('Skip to break'))
    expect(message).toHaveTextContent('Stretch or walk a little. Leave the feeds for later.')
    fireEvent.click(buttonOf('Start'))
    pass(2 * 60_000)
    expect(message).toHaveTextContent('Stretch or walk a little. Leave the feeds for later.')
    fireEvent.click(buttonOf('Back to focus'))
    fireEvent.click(buttonOf('Skip to break'))
    expect(message).toHaveTextContent('Look out of the window. Leave the feeds for later.')
  })

  it('em tela de toque, pede para virar o celular para baixo', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(pointer: coarse)' }))
    open()
    expect(screen.getByText('Put your phone face down')).toBeInTheDocument()
  })

  it('a notificação do fim do foco traz a mesma sugestão da tela', () => {
    const alerts = open()
    fireEvent.click(buttonOf('Start'))
    pass(5 * 60_000 + 250)
    const [{ body }] = alerts.notify.mock.calls[0]
    expect(body).toBe('Time for a short break: 5 minutes. Stretch or walk a little. Leave the feeds for later.')
    expect(screen.getByText('Stretch or walk a little. Leave the feeds for later.')).toBeInTheDocument()
  })

  it('tarefa concluída não mostra mensagem', () => {
    open({ completed: true })
    expect(screen.queryByText('Keep your phone out of reach')).toBeNull()
  })
})
