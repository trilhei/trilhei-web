const LAST_STRETCH = 5

type Props = { remaining: number; seconds: number }

export default function BarraDeTempo({ remaining, seconds }: Props) {
  const acabando = remaining <= LAST_STRETCH
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-apagado">
        <span
          className={`block h-full transition-all ${acabando ? 'bg-tomate' : 'bg-destaque'}`}
          style={{ width: `${(remaining / seconds) * 100}%` }}
        />
      </span>
      <span
        aria-hidden="true"
        className={`w-9 text-right text-sm font-medium tabular-nums ${acabando ? 'text-tomate-escuro' : 'text-tinta-fraca'}`}
      >
        {remaining} s
      </span>
      <span role="status" aria-label="Time left" className="sr-only">
        {acabando && remaining > 0 && `${LAST_STRETCH} seconds left`}
      </span>
    </div>
  )
}
