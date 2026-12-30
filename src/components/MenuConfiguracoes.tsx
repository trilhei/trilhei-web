import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { InfoIcon, SettingsIcon } from 'lucide-react'
import EscolhaDeCores from './EscolhaDeCores'
import SeusDados from './SeusDados'
import { ITEM_DE_MENU } from './itemDeMenu'

export default function MenuConfiguracoes() {
  const [open, setAberto] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  const engrenagem = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return undefined
    function fecharFora(event: PointerEvent) {
      if (!caixa.current?.contains(event.target as Node)) setAberto(false)
    }
    function fecharComEsc(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setAberto(false)
      engrenagem.current?.focus()
    }
    document.addEventListener('pointerdown', fecharFora)
    document.addEventListener('keydown', fecharComEsc)
    return () => {
      document.removeEventListener('pointerdown', fecharFora)
      document.removeEventListener('keydown', fecharComEsc)
    }
  }, [open])

  return (
    <div ref={caixa} className="relative z-20 shrink-0">
      <button
        type="button"
        ref={engrenagem}
        aria-label="Settings"
        title="Settings"
        aria-expanded={open}
        className="-mr-2 flex h-10 w-10 items-center justify-center rounded-xl transition-colors hover:bg-apagado focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
        onClick={() => setAberto(!open)}
      >
        <SettingsIcon aria-hidden="true" />
      </button>

      {open && (
        <div
          role="group"
          aria-label="Settings"
          className="absolute right-0 top-full mt-2 w-72 rounded-2xl bg-cartao p-2 shadow-xl ring-1 ring-apagado"
        >
          <EscolhaDeCores />
          <SeusDados />
          <Link to="/sobre" className={ITEM_DE_MENU}>
            <InfoIcon className="h-5 w-5" aria-hidden="true" />
            About
          </Link>
        </div>
      )}
    </div>
  )
}
