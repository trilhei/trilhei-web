import { MinusIcon, PlusIcon } from 'lucide-react'
import { useLanguage } from '../language/languageContext'
import { LIMITS } from '../tasks/model'

const BUTTON =
  'flex h-10 w-10 items-center justify-center rounded-lg bg-cartao transition-colors hover:bg-apagado focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta disabled:cursor-not-allowed disabled:opacity-40'

type Props = { estimate: number; done: number; onChange: (value: number) => void }

export default function EstimateStepper({ estimate, done, onChange }: Props) {
  const { t } = useLanguage()
  const extras = done - estimate

  return (
    <div role="group" aria-label={t.focus.estimatedPomodoros} className="min-w-0">
      <p className="mb-1 text-sm font-medium text-tinta-fraca">{t.focus.estimatedPomodoros}</p>
      <div className="flex items-center justify-between rounded-xl bg-fundo p-1">
        <button
          type="button"
          aria-label={t.focus.decreaseEstimate}
          className={BUTTON}
          disabled={estimate <= LIMITS.pomodorosMin}
          onClick={() => onChange(estimate - 1)}
        >
          <MinusIcon className="h-4 w-4" />
        </button>
        <output className="font-semibold tabular-nums">{estimate}</output>
        <button
          type="button"
          aria-label={t.focus.increaseEstimate}
          className={BUTTON}
          disabled={estimate >= LIMITS.pomodorosMax}
          onClick={() => onChange(estimate + 1)}
        >
          <PlusIcon className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <div role="img" aria-label={t.focus.sessionsCompleted(done, estimate)} className="flex flex-wrap gap-1.5">
          {Array.from({ length: estimate }, (_, position) => (
            <span
              key={position}
              data-done={position < done}
              className={`h-3 w-3 rounded-full border-2 border-tomate ${position < done ? 'bg-tomate' : ''}`}
            />
          ))}
        </div>
        {extras > 0 && <span className="text-xs font-medium text-tomate-escuro">+{extras}</span>}
      </div>
    </div>
  )
}
