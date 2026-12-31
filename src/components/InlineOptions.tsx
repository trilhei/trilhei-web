import type { ReactNode } from 'react'

export type InlineOption<T> = { value: T; label: ReactNode; description?: string; disabled?: boolean }

export type InlineOptionsProps<T> = {
  nome: string
  options: InlineOption<T>[]
  value: T | null
  onChange: (value: T) => void
  layout?: string
}

export default function InlineOptions<T extends string | number>({
  nome,
  options,
  value,
  onChange,
  layout = 'flex',
}: InlineOptionsProps<T>) {
  return (
    <div className={`${layout} rounded-xl bg-fundo p-1`}>
      {options.map((option) => (
        <label
          key={option.value}
          className={`relative flex-1 ${option.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
        >
          <input
            type="radio"
            name={nome}
            value={option.value}
            aria-label={option.description}
            checked={value === option.value}
            disabled={option.disabled}
            onChange={() => onChange(option.value)}
            className="peer sr-only"
          />
          <span className="flex h-full min-h-10 items-center justify-center rounded-lg px-1 text-center font-medium leading-tight tabular-nums transition-colors hover:bg-apagado peer-checked:bg-destaque peer-checked:text-sobre peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-tinta">
            {option.label}
          </span>
        </label>
      ))}
    </div>
  )
}
