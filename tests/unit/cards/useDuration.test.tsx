import { act, renderHook } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDuration } from '@/cards/useDuration'

let hiddenTab = false
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const switchTab = (value: boolean) =>
  act(() => {
    hiddenTab = value
    document.dispatchEvent(new Event('visibilitychange'))
  })

beforeEach(() => {
  hiddenTab = false
  vi.useFakeTimers()
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hiddenTab)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('useDuration', () => {
  it('diz há quanto tempo o cartão está na tela', () => {
    const { result } = renderHook(() => useDuration(), { wrapper: StrictMode })
    pass(5000)
    expect(result.current()).toBe(5000)
    pass(1500)
    expect(result.current()).toBe(6500)
  })

  it('pausa com o app fora da tela e continua de onde parou', () => {
    const { result } = renderHook(() => useDuration())
    pass(5000)
    switchTab(true)
    pass(60_000)
    expect(result.current()).toBe(5000)
    switchTab(false)
    pass(2000)
    expect(result.current()).toBe(7000)
  })

  it('aberto em segundo plano, só começa quando aparece', () => {
    hiddenTab = true
    const { result } = renderHook(() => useDuration())
    pass(3000)
    expect(result.current()).toBe(0)
    switchTab(false)
    pass(1000)
    expect(result.current()).toBe(1000)
  })
})
