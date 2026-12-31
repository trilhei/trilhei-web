import { useLanguage } from '../language/languageContext'
import { COLOR_THEMES } from '../theme/colorThemes'
import { useTheme } from '../theme/themeContext'
import type { ThemeId } from '../theme/colorThemes'

type SwatchProps = { theme: ThemeId }

function Swatch({ theme }: SwatchProps) {
  return (
    <span
      data-theme={theme}
      aria-hidden="true"
      className="block rounded-xl border border-borda bg-fundo p-2 transition-shadow group-has-[:checked]:ring-2 group-has-[:checked]:ring-destaque group-has-[:focus-visible]:outline group-has-[:focus-visible]:outline-2 group-has-[:focus-visible]:outline-offset-4 group-has-[:focus-visible]:outline-destaque"
    >
      <span className="block space-y-1.5 rounded-lg bg-cartao p-2">
        <span className="block h-1.5 w-3/4 rounded-full bg-tinta" />
        <span className="block h-1.5 w-1/2 rounded-full bg-tinta-fraca" />
        <span className="flex gap-1 pt-0.5">
          <span className="h-3 flex-1 rounded bg-destaque" />
          <span className="h-3 w-3 rounded-full bg-tomate" />
          <span className="h-3 w-3 rounded-full bg-folha" />
        </span>
      </span>
    </span>
  )
}

export default function ColorPicker() {
  const { theme, changeTheme } = useTheme()
  const { t } = useLanguage()

  return (
    <fieldset className="min-w-0 px-2 pb-2 pt-1">
      <legend className="mb-2 text-sm font-medium text-tinta-fraca">{t.settings.colors}</legend>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2">
        {COLOR_THEMES.map((id) => (
          <label key={id} className="group relative cursor-pointer">
            <input
              type="radio"
              name="theme"
              value={id}
              checked={theme === id}
              onChange={() => changeTheme(id)}
              className="peer sr-only"
            />
            <Swatch theme={id} />
            <span className="mt-1 block text-center text-sm peer-checked:font-semibold">{t.settings.themes[id]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
