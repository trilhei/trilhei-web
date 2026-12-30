import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadTimers, saveTimers } from '@/pomodoro/storage'
import { startTimer, emptyTimers } from '@/pomodoro/timers'

const NOW_ISO = 1_000_000_000

describe('armazenamento dos timers', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  it('salva e carrega o mesmo timer, sem tocar na chave das tarefas', () => {
    localStorage.setItem('tasks', '[]')
    const timers = startTimer(emptyTimers(), 'a', NOW_ISO)
    expect(saveTimers(localStorage, timers)).toBe(true)
    expect(loadTimers(localStorage, NOW_ISO)).toEqual(timers)
    expect(localStorage.getItem('tasks')).toBe('[]')
  })

  it('sem nada salvo ou com texto ilegível começa vazio', () => {
    expect(loadTimers(localStorage, NOW_ISO)).toEqual(emptyTimers())
    localStorage.setItem('pomodoro', '{quebrado')
    expect(loadTimers(localStorage, NOW_ISO)).toEqual(emptyTimers())
  })

  it('falha ao gravar não derruba o app', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceeded')
      },
    }
    expect(saveTimers(full, emptyTimers())).toBe(false)
  })
})
