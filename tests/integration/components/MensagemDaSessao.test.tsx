import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { alertasFalsos } from '../../helpers/alertas'
import { renderApp } from '../../helpers/renderApp'

const botao = (name: string) => screen.getByRole('button', { name })
const passar = (ms: number) => act(() => vi.advanceTimersByTime(ms))

function abrir(extra?: object) {
  localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'Ler', focusMinutes: 5, ...extra }]))
  const alerts = alertasFalsos()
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
    abrir()
    const message = screen.getByText('Keep your phone out of reach')
    expect(message).toHaveAttribute('aria-live', 'polite')
    fireEvent.click(botao('Start'))
    expect(message).toHaveTextContent('Keep your phone out of reach')
    fireEvent.click(botao('Skip to break'))
    expect(message).toHaveTextContent('Stretch or walk a little. Leave the feeds for later.')
    fireEvent.click(botao('Start'))
    passar(2 * 60_000)
    expect(message).toHaveTextContent('Stretch or walk a little. Leave the feeds for later.')
    fireEvent.click(botao('Back to focus'))
    fireEvent.click(botao('Skip to break'))
    expect(message).toHaveTextContent('Look out of the window. Leave the feeds for later.')
  })

  it('em tela de toque, pede para virar o celular para baixo', () => {
    vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: consulta === '(pointer: coarse)' }))
    abrir()
    expect(screen.getByText('Put your phone face down')).toBeInTheDocument()
  })

  it('a notificação do fim do foco traz a mesma sugestão da tela', () => {
    const alerts = abrir()
    fireEvent.click(botao('Start'))
    passar(5 * 60_000 + 250)
    const [{ body }] = alerts.notify.mock.calls[0]
    expect(body).toBe('Time for a short break: 5 minutes. Stretch or walk a little. Leave the feeds for later.')
    expect(screen.getByText('Stretch or walk a little. Leave the feeds for later.')).toBeInTheDocument()
  })

  it('tarefa concluída não mostra mensagem', () => {
    abrir({ completed: true })
    expect(screen.queryByText('Keep your phone out of reach')).toBeNull()
  })
})
