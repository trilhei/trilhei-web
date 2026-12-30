import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCountdown } from '@/cards/useCountdown'

let hiddenTab = false
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const switchTab = (value: boolean) =>
  act(() => {
    hiddenTab = value
    document.dispatchEvent(new Event('visibilitychange'))
  })
const renderCountdown = (extra?: object) => {
  const onFinish = vi.fn()
  const hook = renderHook((props) => useCountdown({ connected: true, seconds: 15, onFinish, ...props }), {
    initialProps: extra,
  })
  return { ...hook, onFinish }
}

beforeEach(() => {
  hiddenTab = false
  vi.useFakeTimers()
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hiddenTab)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('useCountdown', () => {
  it('conta os segundos que faltam e avisa uma vez só no fim', () => {
    const { result, onFinish } = renderCountdown()
    expect(result.current).toBe(15)
    pass(5000)
    expect(result.current).toBe(10)
    pass(9900)
    expect(onFinish).not.toHaveBeenCalled()
    pass(60_000)
    expect(result.current).toBe(0)
    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('desligado, não conta', () => {
    const { result, onFinish } = renderCountdown({ connected: false })
    pass(60_000)
    expect(result.current).toBe(15)
    expect(onFinish).not.toHaveBeenCalled()
  })

  it('para onde está quando a pessoa responde', () => {
    const { result, rerender, onFinish } = renderCountdown()
    pass(5000)
    rerender({ connected: false })
    pass(60_000)
    expect(result.current).toBe(10)
    expect(onFinish).not.toHaveBeenCalled()
  })

  it('pausa com o app fora da tela e continua de onde parou', () => {
    const { result, onFinish } = renderCountdown()
    pass(5000)
    switchTab(true)
    pass(60_000)
    expect(onFinish).not.toHaveBeenCalled()
    switchTab(false)
    expect(result.current).toBe(10)
    pass(4000)
    expect(result.current).toBe(6)
  })
})
