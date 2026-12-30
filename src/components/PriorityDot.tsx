import type { Priority } from '../tasks/model'

const DOTS = {
  high: { color: 'bg-tomate', text: 'High priority' },
  medium: { color: 'bg-ambar', text: 'Medium priority' },
  low: { color: 'bg-ceu', text: 'Low priority' },
}

type Props = { priority: Priority }

export default function PriorityDot({ priority }: Props) {
  const { color, text } = DOTS[priority]
  return (
    <span
      data-priority={priority}
      title={text}
      className={`mr-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${color}`}
    >
      <span className="sr-only">{text}</span>
    </span>
  )
}
