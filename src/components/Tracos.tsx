const MINUTE = 60_000

const TONS = {
  foco: { vivo: 'bg-tomate', apagado: 'bg-apagado' },
  rest: { vivo: 'bg-folha', apagado: 'bg-apagado' },
  focoNoEscuro: { vivo: 'bg-painel-foco', apagado: 'bg-painel-traco' },
  descansoNoEscuro: { vivo: 'bg-painel-pausa', apagado: 'bg-painel-traco' },
}

type Props = { duracaoMs: number; restanteMs: number; tom: keyof typeof TONS; className?: string }

export default function Tracos({ duracaoMs, restanteMs, tom, className = 'h-7' }: Props) {
  const total = Math.round(duracaoMs / MINUTE)
  const passados = total - Math.ceil(restanteMs / MINUTE)
  const { vivo, apagado } = TONS[tom]

  return (
    <div aria-hidden="true" className={`flex items-end gap-[3px] ${className}`}>
      {Array.from({ length: total }, (_, minuto) => (
        <span
          key={minuto}
          data-traco={minuto < passados ? 'passado' : 'remaining'}
          className={`flex-1 rounded-sm motion-safe:transition-all ${
            minuto < passados ? `h-1/2 ${apagado}` : `h-full ${vivo}`
          }`}
        />
      ))}
    </div>
  )
}
