import { useLanguage } from '../../language/languageContext'

const LAST_STRETCH = 5

type Props = { remaining: number; seconds: number }

export default function TimeBar({ remaining, seconds }: Props) {
  const { t } = useLanguage()
  const almostOver = remaining <= LAST_STRETCH
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-apagado">
        <span
          className={`block h-full transition-all ${almostOver ? 'bg-tomate' : 'bg-destaque'}`}
          style={{ width: `${(remaining / seconds) * 100}%` }}
        />
      </span>
      <span
        aria-hidden="true"
        className={`w-9 text-right text-sm font-medium tabular-nums ${almostOver ? 'text-tomate-escuro' : 'text-tinta-fraca'}`}
      >
        {remaining} s
      </span>
      <span role="status" aria-label={t.sessions.timeLeft} className="sr-only">
        {almostOver && remaining > 0 && t.sessions.secondsLeft(LAST_STRETCH)}
      </span>
    </div>
  )
}
