import { useLanguage } from '../language/languageContext'
import type { Priority } from '../tasks/model'

const OPTIONS: { value: Priority; color: string; dot: string }[] = [
  { value: 'low', color: 'peer-checked:bg-ceu-escuro', dot: 'bg-ceu' },
  { value: 'medium', color: 'peer-checked:bg-ambar-escuro', dot: 'bg-ambar' },
  { value: 'high', color: 'peer-checked:bg-tomate', dot: 'bg-tomate' },
]

type Props = { priority: Priority; onChange: (priority: Priority) => void }

export default function PrioritySelect({ priority, onChange }: Props) {
  const { t } = useLanguage()
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 text-sm font-medium text-tinta-fraca">{t.tasks.priority}</legend>
      <div className="flex rounded-xl bg-fundo p-1">
        {OPTIONS.map(({ value, color, dot }) => (
          <label key={value} className="relative flex-1 cursor-pointer">
            <input
              type="radio"
              name="priority"
              value={value}
              checked={priority === value}
              onChange={() => onChange(value)}
              className="peer sr-only"
            />
            <span
              className={`flex items-center justify-center min-h-10 gap-1.5 rounded-lg px-2 text-sm font-medium transition-colors hover:bg-apagado peer-checked:text-sobre peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-tinta ${color}`}
            >
              {priority !== value && <span className={`h-2 w-2 rounded-full ${dot}`} />}
              {t.tasks.priorities[value]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
