import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { alertasFalsos } from '../../helpers/alertas'
import { renderApp } from '../../helpers/renderApp'

const MIN = 60_000
const botao = (name: string) => screen.getByRole('button', { name })
const passar = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const skip = (ms: number) => {
  vi.setSystemTime(Date.now() + ms)
  passar(250)
}

function abrir(alerts = alertasFalsos()) {
  const player = { play: vi.fn(), stop: vi.fn(), changeVolume: vi.fn(), wake: vi.fn(), lower: vi.fn() }
  const app = renderApp('/task/a', { alerts, player })
  return { ...app, alerts, player, tocados: () => alerts.play.mock.calls.map(([type]) => type) }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 30, 9))
  localStorage.clear()
  localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'Ler', focusMinutes: 5 }]))
})
afterEach(() => vi.useRealTimers())

describe('avisos da sessão', () => {
  it('um foco de 5 minutos toca o início, a reta final aos 4 e o fim aos 5', () => {
    const { alerts, tocados } = abrir()
    fireEvent.click(botao('Start'))
    expect(tocados()).toEqual(['focus'])
    passar(4 * MIN - 1_000)
    expect(tocados()).toEqual(['focus'])
    passar(1_250)
    expect(tocados()).toEqual(['focus', 'stretch'])
    passar(MIN)
    expect(tocados()).toEqual(['focus', 'stretch'])
    expect(alerts.notify).toHaveBeenCalledTimes(1)
  })

  it('o descanso tem o próprio início e a própria reta final', () => {
    const { tocados } = abrir()
    fireEvent.click(botao('Skip to break'))
    fireEvent.click(botao('Start'))
    passar(4 * MIN + 250)
    expect(tocados()).toEqual(['rest', 'stretch'])
  })

  it('Resume não repete o início, e com menos de 1 minuto não há reta final', () => {
    const { tocados } = abrir()
    fireEvent.click(botao('Start'))
    passar(4 * MIN + 10_000)
    fireEvent.click(botao('Pause'))
    fireEvent.click(botao('Resume'))
    passar(20_000)
    expect(tocados()).toEqual(['focus', 'stretch'])
  })

  it('se o aparelho dormiu e a hora passou, a reta final fica de fora', () => {
    const { tocados } = abrir()
    fireEvent.click(botao('Start'))
    passar(MIN)
    skip(3 * MIN + 45_000)
    expect(tocados()).toEqual(['focus'])
  })

  it('recarregar a página na reta final não repete o aviso', () => {
    const primeira = abrir()
    fireEvent.click(botao('Start'))
    passar(4 * MIN + 500)
    primeira.unmount()
    const { tocados } = abrir()
    passar(5_000)
    expect(tocados()).toEqual([])
  })

  it('o ruído baixa em cada aviso, inclusive no do começo', () => {
    localStorage.setItem('sound', JSON.stringify({ type: 'pink', volume: 40 }))
    const { player } = abrir()
    fireEvent.click(botao('Start'))
    expect(player.lower).toHaveBeenCalledTimes(1)
    passar(4 * MIN + 250)
    expect(player.lower).toHaveBeenCalledTimes(2)
    passar(MIN)
    expect(player.lower).toHaveBeenCalledTimes(3)
  })
})
