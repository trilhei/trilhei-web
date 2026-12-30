import { useEffect, useRef } from 'react'
import type { ReviewInterval } from '../cards/schedule'

const botao =
  'min-h-10 rounded-xl px-3 font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-painel-texto'

const rotuloDe = (dias: ReviewInterval) => (dias === 1 ? 'Tomorrow' : `In ${dias} days`)

type Props = { options: ReviewInterval[]; onChoose: (dias: ReviewInterval) => void; onClose: () => void }

export default function ReviewDialog({ options, onChoose, onClose }: Props) {
  const caixa = useRef<HTMLDivElement>(null)

  // Na captura, a pergunta fecha antes de o toque chegar ao botão, que pode abrir a pergunta de outra tarefa
  useEffect(() => {
    const aoTocar = ({ target }: MouseEvent) => {
      if (!caixa.current?.contains(target as Node)) onClose()
    }
    document.addEventListener('click', aoTocar, true)
    return () => document.removeEventListener('click', aoTocar, true)
  }, [onClose])

  return (
    <div
      ref={caixa}
      role="group"
      aria-labelledby="pergunta-de-revisao"
      className="pointer-events-auto w-full max-w-sm rounded-2xl bg-painel p-3 text-sm text-painel-texto shadow-xl"
    >
      <p id="pergunta-de-revisao" className="px-1 font-medium">
        Review it again?
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((dias, index) => (
          <button
            key={dias}
            type="button"
            onClick={() => onChoose(dias)}
            className={`${botao} ${
              index === 0
                ? 'bg-painel-texto text-painel hover:bg-painel-fraco'
                : 'bg-painel-texto/10 hover:bg-painel-texto/20'
            }`}
          >
            {rotuloDe(dias)}
          </button>
        ))}
        <button type="button" onClick={onClose} className={`${botao} hover:bg-painel-texto/10`}>
          No review
        </button>
      </div>
    </div>
  )
}
