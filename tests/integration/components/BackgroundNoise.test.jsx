import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../helpers/renderApp'

const tocadorFalso = () => ({
  play: vi.fn(),
  stop: vi.fn(),
  changeVolume: vi.fn(),
  wake: vi.fn(),
  lower: vi.fn(),
})
const botao = (name) => screen.getByRole('button', { name })
const option = (name) => screen.getByRole('radio', { name })
const last = ({ play, stop }) => {
  const [a, b] = [play, stop].map((f) => f.mock.invocationCallOrder.at(-1) ?? 0)
  return a > b ? play.mock.calls.at(-1)[0] : 'silêncio'
}

function abrir(sound) {
  localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'Ler', focusMinutes: 5 }]))
  if (sound) localStorage.setItem('som', JSON.stringify(sound))
  const player = tocadorFalso()
  return { player, ...renderApp('/task/a', { player }) }
}

describe('ruído durante o foco', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 11, 23, 9))
  })
  afterEach(() => vi.useRealTimers())

  const pessoa = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

  it('começa em Off, sem o volume na tela', () => {
    abrir()
    expect(option('Off')).toBeChecked()
    expect(screen.getAllByRole('radio', { name: /^(Off|Pink|White|Brown)$/ })).toHaveLength(4)
    expect(screen.queryByRole('slider', { name: 'Volume' })).not.toBeInTheDocument()
  })

  it('toca só com o foco rodando: para no Pause, volta no Resume e para no Restart', async () => {
    const { player } = abrir()
    const p = pessoa()
    await p.click(option('Pink'))
    expect(last(player)).toBe('silêncio')
    await p.click(botao('Start'))
    expect(last(player)).toBe('rosa')
    await p.click(botao('Pause'))
    expect(last(player)).toBe('silêncio')
    await p.click(botao('Resume'))
    expect(last(player)).toBe('rosa')
    await p.click(botao('Restart'))
    expect(last(player)).toBe('silêncio')
  })

  it('para no fim do foco e continua parado com o descanso rodando', async () => {
    const { player } = abrir({ tipo: 'marrom', volume: 40 })
    const p = pessoa()
    await p.click(botao('Start'))
    expect(last(player)).toBe('marrom')
    act(() => vi.advanceTimersByTime(5 * 60_000 + 500))
    expect(last(player)).toBe('silêncio')
    await p.click(botao('Start'))
    expect(screen.getByText('Short break')).toBeInTheDocument()
    expect(last(player)).toBe('silêncio')
    expect(screen.queryByRole('radio', { name: 'Pink' })).not.toBeInTheDocument()
  })

  it('pular o foco para o ruído', async () => {
    const { player } = abrir({ tipo: 'rosa', volume: 40 })
    const p = pessoa()
    await p.click(botao('Start'))
    await p.click(botao('Skip to break'))
    expect(last(player)).toBe('silêncio')
  })

  it('trocar o ruído com o foco rodando não mexe no tempo', async () => {
    const { player } = abrir({ tipo: 'rosa', volume: 40 })
    const p = pessoa()
    await p.click(botao('Start'))
    const before = JSON.parse(localStorage.getItem('pomodoro')).porTarefa.a.fimEm
    await p.click(option('White'))
    expect(last(player)).toBe('branco')
    expect(JSON.parse(localStorage.getItem('pomodoro')).porTarefa.a.fimEm).toBe(before)
    await p.click(option('Off'))
    expect(last(player)).toBe('silêncio')
    expect(botao('Pause')).toBeInTheDocument()
  })

  it('o volume muda na hora e fica guardado para a próxima vez', async () => {
    const { player, unmount } = abrir({ tipo: 'rosa', volume: 40 })
    fireEvent.change(screen.getByRole('slider', { name: 'Volume' }), { target: { value: '75' } })
    expect(player.changeVolume).toHaveBeenLastCalledWith(75)
    unmount()
    renderApp('/task/a', { player: tocadorFalso() })
    expect(option('Pink')).toBeChecked()
    expect(screen.getByRole('slider', { name: 'Volume' })).toHaveValue('75')
  })

  it('ir para a lista mantém o som, e concluir a tarefa o encerra', async () => {
    const { player } = abrir({ tipo: 'rosa', volume: 40 })
    const p = pessoa()
    await p.click(botao('Start'))
    player.stop.mockClear()
    await p.click(botao('Back'))
    expect(player.stop).not.toHaveBeenCalled()
    await p.click(botao('Complete task'))
    expect(last(player)).toBe('silêncio')
  })

  it('reaberto com o foco rodando, o primeiro toque acorda o som', async () => {
    const now = Date.now()
    localStorage.setItem(
      'pomodoro',
      JSON.stringify({
        ativa: 'a',
        porTarefa: {
          a: {
            periodo: 'foco',
            rodando: true,
            fimEm: now + 200_000,
            restanteMs: 300_000,
            focosConcluidos: 0,
            minutos: 5,
          },
        },
      }),
    )
    const { player } = abrir({ tipo: 'rosa', volume: 40 })
    expect(last(player)).toBe('rosa')
    expect(player.wake).not.toHaveBeenCalled()
    fireEvent.pointerUp(document.body)
    expect(player.wake).toHaveBeenCalled()
  })

  it('a escolha feita em outra aba aparece nesta', () => {
    abrir()
    const newValue = JSON.stringify({ tipo: 'branco', volume: 20 })
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'som', newValue, storageArea: localStorage }))
    })
    expect(option('White')).toBeChecked()
  })
})
