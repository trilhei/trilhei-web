import type { Priority } from '../tasks/model'

const OPCOES: { value: Priority; label: string; cor: string; ponto: string }[] = [
  { value: 'baixa', label: 'Low', cor: 'peer-checked:bg-ceu-escuro', ponto: 'bg-ceu' },
  { value: 'media', label: 'Medium', cor: 'peer-checked:bg-ambar-escuro', ponto: 'bg-ambar' },
  { value: 'alta', label: 'High', cor: 'peer-checked:bg-tomate', ponto: 'bg-tomate' },
]

type Props = { priority: Priority; onChange: (priority: Priority) => void }

export default function PrioritySelect({ priority, onChange }: Props) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 text-sm font-medium text-tinta-fraca">Priority</legend>
      <div className="flex rounded-xl bg-fundo p-1">
        {OPCOES.map(({ value, label, cor, ponto }) => (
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
              className={`flex items-center justify-center min-h-10 gap-1.5 rounded-lg px-2 text-sm font-medium transition-colors hover:bg-apagado peer-checked:text-sobre peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-tinta ${cor}`}
            >
              {priority !== value && <span className={`h-2 w-2 rounded-full ${ponto}`} />}
              {label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
