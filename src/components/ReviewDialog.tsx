import { useEffect, useRef } from 'react'
import { useLanguage } from '../language/languageContext'
import type { ReviewInterval } from '../cards/schedule'

const BUTTON =
  'min-h-10 rounded-xl px-3 font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-painel-texto'

type Props = { options: ReviewInterval[]; onChoose: (days: ReviewInterval) => void; onClose: () => void }

export default function ReviewDialog({ options, onChoose, onClose }: Props) {
  const { t } = useLanguage()
  const box = useRef<HTMLDivElement>(null)

  // Na fase de captura, o diálogo fecha antes de o toque chegar a um botão que pode abrir o diálogo de outra tarefa
  useEffect(() => {
    const onTap = ({ target }: MouseEvent) => {
      if (!box.current?.contains(target as Node)) onClose()
    }
    document.addEventListener('click', onTap, true)
    return () => document.removeEventListener('click', onTap, true)
  }, [onClose])

  return (
    <div
      ref={box}
      role="group"
      aria-labelledby="review-dialog"
      className="pointer-events-auto w-full max-w-sm rounded-2xl bg-painel p-3 text-sm text-painel-texto shadow-xl"
    >
      <p id="review-dialog" className="px-1 font-medium">
        {t.tasks.reviewAgain}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((days, index) => (
          <button
            key={days}
            type="button"
            onClick={() => onChoose(days)}
            className={`${BUTTON} ${
              index === 0
                ? 'bg-painel-texto text-painel hover:bg-painel-fraco'
                : 'bg-painel-texto/10 hover:bg-painel-texto/20'
            }`}
          >
            {t.tasks.reviewIn(days)}
          </button>
        ))}
        <button type="button" onClick={onClose} className={`${BUTTON} hover:bg-painel-texto/10`}>
          {t.tasks.noReview}
        </button>
      </div>
    </div>
  )
}
