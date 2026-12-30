import { useEffect, useEffectEvent, useState } from 'react'

const STEP_MS = 200

type Countdown = { connected: boolean; seconds: number; onFinish: () => void }

export function useCountdown({ connected, seconds, onFinish }: Countdown) {
  const [msLeft, setMsLeft] = useState(seconds * 1000)
  const finish = useEffectEvent(onFinish)
  const howLongLeft = useEffectEvent(() => msLeft)

  useEffect(() => {
    if (!connected) return undefined
    let missing = howLongLeft()
    let last = performance.now()
    let onScreen = !document.hidden

    // Só conta o tempo com o app na tela. Fora dela, o navegador atrasa o intervalo
    function count() {
      const now = performance.now()
      if (onScreen) missing = Math.max(0, missing - (now - last))
      last = now
      onScreen = !document.hidden
      setMsLeft(missing)
      if (missing === 0) {
        stop()
        finish()
      }
    }
    const id = setInterval(count, STEP_MS)
    document.addEventListener('visibilitychange', count)
    function stop() {
      clearInterval(id)
      document.removeEventListener('visibilitychange', count)
    }
    return stop
  }, [connected])

  return Math.ceil(msLeft / 1000)
}
