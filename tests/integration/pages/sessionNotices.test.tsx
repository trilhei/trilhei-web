import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { renderApp } from '../../helpers/renderApp'

const MIN = 60_000
const buttonOf = (name: string) => screen.getByRole('button', { name })
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const skip = (ms: number) => {
  vi.setSystemTime(Date.now() + ms)
  pass(250)
}

function open(alerts = fakeAlerts()) {
  const player = { play: vi.fn(), stop: vi.fn(), changeVolume: vi.fn(), wake: vi.fn(), lower: vi.fn() }
  const app = renderApp('/task/a', { alerts, player })
  return { ...app, alerts, player, played: () => alerts.play.mock.calls.map(([type]) => type) }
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
    const { alerts, played } = open()
    fireEvent.click(buttonOf('Start'))
    expect(played()).toEqual(['focus'])
    pass(4 * MIN - 1_000)
    expect(played()).toEqual(['focus'])
    pass(1_250)
    expect(played()).toEqual(['focus', 'stretch'])
    pass(MIN)
    expect(played()).toEqual(['focus', 'stretch'])
    expect(alerts.notify).toHaveBeenCalledTimes(1)
  })

  it('o descanso tem o próprio início e a própria reta final', () => {
    const { played } = open()
    fireEvent.click(buttonOf('Skip to break'))
    fireEvent.click(buttonOf('Start'))
    pass(4 * MIN + 250)
    expect(played()).toEqual(['rest', 'stretch'])
  })

  it('Resume não repete o início, e com menos de 1 minuto não há reta final', () => {
    const { played } = open()
    fireEvent.click(buttonOf('Start'))
    pass(4 * MIN + 10_000)
    fireEvent.click(buttonOf('Pause'))
    fireEvent.click(buttonOf('Resume'))
    pass(20_000)
    expect(played()).toEqual(['focus', 'stretch'])
  })

  it('se o aparelho dormiu e a hora passou, a reta final fica de fora', () => {
    const { played } = open()
    fireEvent.click(buttonOf('Start'))
    pass(MIN)
    skip(3 * MIN + 45_000)
    expect(played()).toEqual(['focus'])
  })

  it('recarregar a página na reta final não repete o aviso', () => {
    const firstOne = open()
    fireEvent.click(buttonOf('Start'))
    pass(4 * MIN + 500)
    firstOne.unmount()
    const { played } = open()
    pass(5_000)
    expect(played()).toEqual([])
  })

  it('o ruído baixa em cada aviso, inclusive no do começo', () => {
    localStorage.setItem('sound', JSON.stringify({ type: 'pink', volume: 40 }))
    const { player } = open()
    fireEvent.click(buttonOf('Start'))
    expect(player.lower).toHaveBeenCalledTimes(1)
    pass(4 * MIN + 250)
    expect(player.lower).toHaveBeenCalledTimes(2)
    pass(MIN)
    expect(player.lower).toHaveBeenCalledTimes(3)
  })
})
