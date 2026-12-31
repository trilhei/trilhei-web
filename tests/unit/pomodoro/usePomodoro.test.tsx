import { StrictMode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useLanguage } from '@/language/languageContext'
import { PomodoroProvider } from '@/pomodoro/PomodoroProvider'
import { usePomodoro, useTimers } from '@/pomodoro/usePomodoro'
import { TasksProvider } from '@/tasks/TasksContext'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { readSaved } from '../../helpers/readSaved'
import { WithLanguage } from '../../helpers/WithLanguage'
import type { ReactNode } from 'react'

const MIN = 60_000

const doneCount = () => readSaved('tasks')[0].pomodorosDone

function renderPomodoro() {
  localStorage.clear()
  localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'A' }]))
  const alerts = fakeAlerts()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <StrictMode>
      <WithLanguage>
        <TasksProvider>
          <PomodoroProvider alerts={alerts}>{children}</PomodoroProvider>
        </TasksProvider>
      </WithLanguage>
    </StrictMode>
  )
  return {
    ...renderHook(() => ({ ...usePomodoro({ id: 'a', focusMinutes: 25 }), ...useLanguage() }), { wrapper }),
    alerts,
  }
}

describe('usePomodoro', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 18, 9, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('começa pausado em foco com 25 minutos e sem timer ativo', () => {
    const { result } = renderPomodoro()
    expect(result.current.state.period).toBe('focus')
    expect(result.current.state.running).toBe(false)
    expect(result.current.remainingMs).toBe(25 * MIN)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('o tempo restante cai conforme o relógio avança', () => {
    const { result } = renderPomodoro()
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(MIN))
    expect(result.current.remainingMs).toBe(24 * MIN)
  })

  it('25 minutos de foco contam exatamente um pomodoro, mesmo no StrictMode', () => {
    const { result } = renderPomodoro()
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(25 * MIN + 5_000))
    expect(doneCount()).toBe(1)
    expect(result.current.state.period).toBe('shortBreak')
    expect(result.current.state.running).toBe(false)
    expect(result.current.remainingMs).toBe(5 * MIN)
  })

  it('o fim de uma pausa não conta pomodoro', () => {
    const { result } = renderPomodoro()
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(25 * MIN + 1_000))
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(5 * MIN + 1_000))
    expect(doneCount()).toBe(1)
    expect(result.current.state.period).toBe('focus')
  })

  it('pausar congela o tempo restante', () => {
    const { result } = renderPomodoro()
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(2 * MIN))
    act(() => result.current.pause())
    act(() => vi.advanceTimersByTime(10 * MIN))
    expect(result.current.remainingMs).toBe(23 * MIN)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('reiniciar volta para 25:00 pausado', () => {
    const { result } = renderPomodoro()
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(3 * MIN))
    act(() => result.current.reset())
    expect(result.current.remainingMs).toBe(25 * MIN)
    expect(result.current.state.running).toBe(false)
  })

  it('ao desmontar com o timer rodando, nenhum timer fica pendente', () => {
    const { result, unmount } = renderPomodoro()
    act(() => result.current.start())
    expect(vi.getTimerCount()).toBe(1)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('avisa uma vez no fim de cada período e nunca antes', () => {
    const { result, alerts } = renderPomodoro()
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(24 * MIN))
    expect(alerts.notify).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(MIN + 1_000))
    expect(alerts.notify).toHaveBeenCalledTimes(1)
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(5 * MIN + 1_000))
    expect(alerts.notify).toHaveBeenCalledTimes(2)
  })

  it('se o idioma muda com o foco rodando, a aba e o aviso do fim saem no idioma novo, sem mexer no tempo', async () => {
    const original = document.title
    const { result, alerts, unmount } = renderPomodoro()
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(MIN))
    expect(document.title).toBe('24:00 · Focus')
    const { endsAt } = result.current.state
    await act(async () => {
      result.current.changeLanguage('pt')
      await vi.dynamicImportSettled()
    })
    expect(result.current.language).toBe('pt')
    expect(document.title).toBe('24:00 · Foco')
    expect(result.current.state).toMatchObject({ running: true, endsAt })
    act(() => vi.advanceTimersByTime(24 * MIN))
    expect(alerts.notify).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ title: 'Foco concluído!' }), endsAt)
    expect(doneCount()).toBe(1)
    unmount()
    expect(document.title).toBe(original)
  })

  it('fora do provider explica o que falta', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderHook(() => useTimers())).toThrow('useTimers must be used inside <PomodoroProvider>')
    vi.restoreAllMocks()
  })

  describe('pular e voltar ao foco', () => {
    it('pular o foco conta o pomodoro uma vez, mesmo no StrictMode, e não dispara o aviso', () => {
      const { result, alerts } = renderPomodoro()
      act(() => result.current.start())
      act(() => vi.advanceTimersByTime(10 * MIN))
      act(() => result.current.skip())
      expect(doneCount()).toBe(1)
      expect(alerts.notify).not.toHaveBeenCalled()
      expect(result.current.state.period).toBe('shortBreak')
      expect(result.current.remainingMs).toBe(5 * MIN)
      expect(vi.getTimerCount()).toBe(0)
    })

    it('voltar ao foco durante a pausa recomeça 25 minutos sem contar pomodoro', () => {
      const { result } = renderPomodoro()
      act(() => result.current.skip())
      act(() => result.current.start())
      act(() => vi.advanceTimersByTime(2 * MIN))
      act(() => result.current.backToFocus())
      expect(doneCount()).toBe(1)
      expect(result.current.state.period).toBe('focus')
      expect(result.current.state.running).toBe(false)
      expect(result.current.remainingMs).toBe(25 * MIN)
    })
  })
})
