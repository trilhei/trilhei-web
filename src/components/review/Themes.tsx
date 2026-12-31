import { useLanguage } from '../../language/languageContext'
import type { Card } from '../../cards/model'

type Theme = { value: string | null; name: string; total: number; language?: string }

type Props = { cards: Card[]; value: string | null; onChange: (theme: string | null) => void }

export default function Themes({ cards, value, onChange }: Props) {
  const { t } = useLanguage()
  const names = [...new Set(cards.map(({ theme }) => theme))]
  const themes: Theme[] = [
    { value: null, name: t.review.allThemes, total: cards.length },
    ...names.map((name) => ({
      value: name,
      name,
      total: cards.filter(({ theme }) => theme === name).length,
      language: 'pt-BR',
    })),
  ]
  return (
    <fieldset className="min-w-0 text-sm">
      <legend className="mb-1 font-medium text-tinta-fraca">{t.review.theme}</legend>
      <div className="flex flex-wrap gap-2">
        {themes.map(({ value: theme, name, total, language }) => (
          <label key={name} className="relative max-w-full cursor-pointer">
            <input
              type="radio"
              name="theme"
              aria-label={name}
              lang={language}
              checked={value === theme}
              onChange={() => onChange(theme)}
              className="peer sr-only"
            />
            <span className="flex min-h-10 items-center gap-2 rounded-xl bg-fundo px-3 font-medium transition-colors hover:bg-apagado peer-checked:bg-destaque peer-checked:text-sobre peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-tinta">
              <span lang={language}>{name}</span>
              <span className="tabular-nums opacity-80">{total}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
