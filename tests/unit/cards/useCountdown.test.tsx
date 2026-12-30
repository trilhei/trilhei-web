import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCountdown } from '@/cards/useCountdown'

let escondida = false
const passar = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const mudarAba = (value: boolean) =>
  act(() => {
    escondida = value
    document.dispatchEvent(new Event('visibilitychange'))
  })
const usar = (extra?: object) => {
  const onFinish = vi.fn()
  const hook = renderHook((props) => useCountdown({ connected: true, seconds: 15, onFinish, ...props }), {
    initialProps: extra,
  })
  return { ...hook, onFinish }
}

beforeEach(() => {
  escondida = false
  vi.useFakeTimers()
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => escondida)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('useCountdown', () => {
  it('conta os segundos que faltam e avisa uma vez só no fim', () => {
    const { result, onFinish } = usar()
    expect(result.current).toBe(15)
    passar(5000)
    expect(result.current).toBe(10)
    passar(9900)
    expect(onFinish).not.toHaveBeenCalled()
    passar(60_000)
    expect(result.current).toBe(0)
    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('desligado, não conta', () => {
    const { result, onFinish } = usar({ connected: false })
    passar(60_000)
    expect(result.current).toBe(15)
    expect(onFinish).not.toHaveBeenCalled()
  })

  it('para onde está quando a pessoa responde', () => {
    const { result, rerender, onFinish } = usar()
    passar(5000)
    rerender({ connected: false })
    passar(60_000)
    expect(result.current).toBe(10)
    expect(onFinish).not.toHaveBeenCalled()
  })

  it('pausa com o app fora da tela e continua de onde parou', () => {
    const { result, onFinish } = usar()
    passar(5000)
    mudarAba(true)
    passar(60_000)
    expect(onFinish).not.toHaveBeenCalled()
    mudarAba(false)
    expect(result.current).toBe(10)
    passar(4000)
    expect(result.current).toBe(6)
  })
})
