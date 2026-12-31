import { useLanguage } from '../language/languageContext'
import type { Priority } from '../tasks/model'

const COLORS = { high: 'bg-tomate', medium: 'bg-ambar', low: 'bg-ceu' }

type Props = { priority: Priority }

export default function PriorityDot({ priority }: Props) {
  const { t } = useLanguage()
  const text = t.tasks.priorityNames[priority]
  return (
    <span
      data-priority={priority}
      title={text}
      className={`mr-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${COLORS[priority]}`}
    >
      <span className="sr-only">{text}</span>
    </span>
  )
}
