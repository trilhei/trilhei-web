import type { ReactNode } from 'react'

export type InlineOption<T> = { value: T; label: ReactNode; description?: string; desligada?: boolean }

export type InlineOptionsProps<T> = {
  nome: string
  options: InlineOption<T>[]
  value: T | null
  onChange: (value: T) => void
  disposicao?: string
}

export default function OpcoesEmLinha<T extends string | number>({
  nome,
  options,
  value,
  onChange,
  disposicao = 'flex',
}: InlineOptionsProps<T>) {
  return (
    <div className={`${disposicao} rounded-xl bg-fundo p-1`}>
      {options.map((opcao) => (
        <label
          key={opcao.value}
          className={`relative flex-1 ${opcao.desligada ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
        >
          <input
            type="radio"
            name={nome}
            value={opcao.value}
            aria-label={opcao.description}
            checked={value === opcao.value}
            disabled={opcao.desligada}
            onChange={() => onChange(opcao.value)}
            className="peer sr-only"
          />
          <span className="flex h-full min-h-10 items-center justify-center rounded-lg px-1 text-center font-medium leading-tight tabular-nums transition-colors hover:bg-apagado peer-checked:bg-destaque peer-checked:text-sobre peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-tinta">
            {opcao.label}
          </span>
        </label>
      ))}
    </div>
  )
}
