import { useEffect, useEffectEvent, useState } from 'react'

const PASSO_MS = 200

type Countdown = { ligado: boolean; seconds: number; aoAcabar: () => void }

export function useTempo({ ligado, seconds, aoAcabar }: Countdown) {
  const [faltaMs, setFaltaMs] = useState(seconds * 1000)
  const acabar = useEffectEvent(aoAcabar)
  const quantoFalta = useEffectEvent(() => faltaMs)

  useEffect(() => {
    if (!ligado) return undefined
    let missing = quantoFalta()
    let last = performance.now()
    let naTela = !document.hidden

    // Desconta só o tempo com o app na tela. Fora dela, o navegador atrasa o intervalo
    function contar() {
      const now = performance.now()
      if (naTela) missing = Math.max(0, missing - (now - last))
      last = now
      naTela = !document.hidden
      setFaltaMs(missing)
      if (missing === 0) {
        parar()
        acabar()
      }
    }
    const id = setInterval(contar, PASSO_MS)
    document.addEventListener('visibilitychange', contar)
    function parar() {
      clearInterval(id)
      document.removeEventListener('visibilitychange', contar)
    }
    return parar
  }, [ligado])

  return Math.ceil(faltaMs / 1000)
}
