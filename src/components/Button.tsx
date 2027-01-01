import type { ComponentProps } from 'react'

const VARIANTS = {
  focus: 'bg-tomate text-sobre hover:bg-tomate-escuro',
  primary: 'bg-destaque text-sobre hover:bg-destaque-forte',
  secondary: 'bg-fundo text-tinta hover:bg-apagado',
  outline: 'border border-tinta text-tinta hover:bg-apagado',
  subtle: 'text-tinta-fraca hover:bg-fundo hover:text-tinta',
  danger: 'text-tomate-escuro hover:bg-tomate-fundo',
}

type Props = ComponentProps<'button'> & { variant?: keyof typeof VARIANTS }

// Tira className das props para juntá-la às classes padrão,
// em vez de uma substituir a outra. Os filhos vão junto em {...props}.
export default function Button({ className = '', variant = 'secondary', type = 'button', ...props }: Props) {
  return (
    <button
      type={type}
      {...props}
      className={`inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-xl px-4 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta ${VARIANTS[variant]} ${className}`}
    />
  )
}
