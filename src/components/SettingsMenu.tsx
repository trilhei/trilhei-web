import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { InfoIcon, SettingsIcon } from 'lucide-react'
import ColorPicker from './ColorPicker'
import LanguagePicker from './LanguagePicker'
import YourData from './YourData'
import { MENU_ITEM } from './menuItem'
import { useLanguage } from '../language/languageContext'

export default function SettingsMenu() {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const gear = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return undefined
    function closeOutside(event: PointerEvent) {
      if (!box.current?.contains(event.target as Node)) setOpen(false)
    }
    function closeOnEsc(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      gear.current?.focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEsc)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEsc)
    }
  }, [open])

  return (
    <div ref={box} className="relative z-20 shrink-0">
      <button
        type="button"
        ref={gear}
        aria-label={t.settings.settings}
        title={t.settings.settings}
        aria-expanded={open}
        className="-mr-2 flex h-10 w-10 items-center justify-center rounded-xl transition-colors hover:bg-apagado focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
        onClick={() => setOpen(!open)}
      >
        <SettingsIcon aria-hidden="true" />
      </button>

      {open && (
        <div
          role="group"
          aria-label={t.settings.settings}
          className="absolute right-0 top-full mt-2 w-72 rounded-2xl bg-cartao p-2 shadow-xl ring-1 ring-apagado"
        >
          <ColorPicker />
          <LanguagePicker />
          <YourData />
          <Link to="/about" className={MENU_ITEM}>
            <InfoIcon className="h-5 w-5" aria-hidden="true" />
            {t.settings.about}
          </Link>
        </div>
      )}
    </div>
  )
}
