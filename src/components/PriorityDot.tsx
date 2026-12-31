import type { Priority } from '../tasks/model'

const DOTS = {
  alta: { color: 'bg-tomate', texto: 'High priority' },
  media: { color: 'bg-ambar', texto: 'Medium priority' },
  baixa: { color: 'bg-ceu', texto: 'Low priority' },
}

type Props = { priority: Priority }

export default function PriorityDot({ priority }: Props) {
  const { color, texto } = DOTS[priority]
  return (
    <span
      data-prioridade={priority}
      title={texto}
      className={`mr-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${color}`}
    >
      <span className="sr-only">{texto}</span>
    </span>
  )
}
