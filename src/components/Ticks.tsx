const MINUTE = 60_000

const TONES = {
  focus: { on: 'bg-tomate', off: 'bg-apagado' },
  rest: { on: 'bg-folha', off: 'bg-apagado' },
  focusInDark: { on: 'bg-painel-foco', off: 'bg-painel-traco' },
  restInDark: { on: 'bg-painel-pausa', off: 'bg-painel-traco' },
}

type Props = { durationMs: number; remainingMs: number; tone: keyof typeof TONES; className?: string }

export default function Ticks({ durationMs, remainingMs, tone, className = 'h-7' }: Props) {
  const total = Math.round(durationMs / MINUTE)
  const elapsed = total - Math.ceil(remainingMs / MINUTE)
  const { on, off } = TONES[tone]

  return (
    <div aria-hidden="true" className={`flex items-end gap-[3px] ${className}`}>
      {Array.from({ length: total }, (_, minute) => (
        <span
          key={minute}
          data-tick={minute < elapsed ? 'past' : 'remaining'}
          className={`flex-1 rounded-sm motion-safe:transition-all ${
            minute < elapsed ? `h-1/2 ${off}` : `h-full ${on}`
          }`}
        />
      ))}
    </div>
  )
}
