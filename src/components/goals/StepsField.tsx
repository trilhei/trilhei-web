import { useId } from 'react'
import { listError } from '../../goals/stepList'
import { useLanguage } from '../../language/languageContext'
import type { readList } from '../../goals/stepList'

const VISIBLE_ERRORS = 3

type Props = { label: string; value: string; list: ReturnType<typeof readList>; onChange: (text: string) => void }

export default function StepsField({ label, value, list, onChange }: Props) {
  const { t } = useLanguage()
  const id = useId()
  const modules = list.modules.filter(({ name }) => name !== '').length

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-tinta-fraca">
        {label}
      </label>
      <textarea
        id={id}
        rows={5}
        value={value}
        placeholder={t.goals.stepsExample}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 block w-full rounded-xl border border-borda bg-cartao px-3 py-2 text-tinta placeholder:text-tinta-fraca outline-none focus:border-tinta focus:ring-2 focus:ring-apagado"
      />
      <p className="mt-1 text-sm text-tinta-fraca">{t.goals.stepsHelp}</p>
      <div aria-live="polite" className="text-sm">
        {list.steps + modules > 0 && <p className="mt-1 font-medium">{t.goals.preview(modules, list.steps)}</p>}
        {list.errors
          .slice(0, VISIBLE_ERRORS)
          .map((error) => listError(error, t))
          .map((text) => (
            <p key={text} className="mt-1 text-tomate-escuro">
              {text}
            </p>
          ))}
      </div>
    </div>
  )
}
