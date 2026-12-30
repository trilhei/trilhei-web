import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useNow } from '@/hooks/useNow'

const INICIO = new Date(2026, 11, 18, 10, 0).getTime()

describe('useNow', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(INICIO)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('devolve o horário atual', () => {
    const { result } = renderHook(() => useNow())
    expect(result.current).toBe(INICIO)
  })

  it('não muda antes de 60 segundos', () => {
    const { result } = renderHook(() => useNow())
    act(() => vi.advanceTimersByTime(59_000))
    expect(result.current).toBe(INICIO)
  })

  it('atualiza depois de 60 segundos', () => {
    const { result } = renderHook(() => useNow())
    act(() => vi.advanceTimersByTime(60_000))
    expect(result.current).toBe(INICIO + 60_000)
  })

  it('cancela o intervalo ao desmontar, sem deixar timer pendente', () => {
    const { unmount } = renderHook(() => useNow())
    expect(vi.getTimerCount()).toBe(1)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
