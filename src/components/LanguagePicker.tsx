import InlineOptions from './InlineOptions'
import { useLanguage } from '../language/languageContext'
import { LANGUAGES } from '../language/languages'

// Cada nome fica no próprio idioma, para quem não entende o que está na tela achar o seu
const OPTIONS = LANGUAGES.map(({ id, name, lang }) => ({ value: id, label: <span lang={lang}>{name}</span> }))

export default function LanguagePicker() {
  const { t, chosen, failed, changeLanguage } = useLanguage()

  return (
    <fieldset className="min-w-0 px-2 pb-2 pt-1">
      <legend className="mb-2 text-sm font-medium text-tinta-fraca">{t.settings.language}</legend>
      <InlineOptions name="language" options={OPTIONS} value={chosen} onChange={changeLanguage} />
      <p role="status" className="pt-2 text-sm text-tinta-fraca empty:hidden">
        {failed && t.settings.languageFailed}
      </p>
    </fieldset>
  )
}
