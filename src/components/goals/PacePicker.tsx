import InlineOptions from '../InlineOptions'
import { useLanguage } from '../../language/languageContext'
import { capitalized, weekdays } from '../../lib/dates'
import type { Pace } from '../../goals/model'

// Os dias de `weekdays`, em que 0 é domingo, a partir de segunda
const DAYS = [1, 2, 3, 4, 5, 6, 0]
const COUNTS = [1, 2, 3]

type Props = { perDay: number; days: number[]; onChange: (pace: Pace) => void }

export default function PacePicker({ perDay, days, onChange }: Props) {
  const { t, locale } = useLanguage()
  const names = weekdays(locale).map(capitalized)
  const options = [
    { value: 0, label: t.goals.noSteps, description: t.goals.noPace },
    ...COUNTS.map((n) => ({ value: n, label: String(n), description: t.goals.steps(n) })),
  ]
  const changeDay = (day: number) =>
    onChange({ perDay, days: days.includes(day) ? days.filter((other) => other !== day) : [...days, day] })

  return (
    <div className="space-y-3 text-sm">
      <fieldset className="min-w-0">
        <legend className="mb-1 font-medium text-tinta-fraca">{t.goals.stepsPerDay}</legend>
        <InlineOptions
          name="perDay"
          options={options}
          value={perDay}
          onChange={(newItem) => onChange({ perDay: newItem, days })}
        />
      </fieldset>
      {perDay > 0 && (
        <fieldset className="min-w-0">
          <legend className="mb-1 font-medium text-tinta-fraca">{t.goals.days}</legend>
          <div className="grid grid-cols-7 gap-0.5 rounded-xl bg-fundo p-1">
            {DAYS.map((day) => (
              <label key={day} className="relative cursor-pointer">
                <input
                  type="checkbox"
                  aria-label={names[day]}
                  checked={days.includes(day)}
                  onChange={() => changeDay(day)}
                  className="peer sr-only"
                />
                <span className="flex min-h-10 items-center justify-center rounded-lg font-medium transition-colors hover:bg-apagado peer-checked:bg-destaque peer-checked:text-sobre peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-tinta">
                  {names[day]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <p aria-live="polite" className="text-tinta-fraca">
        {perDay > 0 && days.length > 0 ? t.goals.goesToToday : t.goals.staysOutOfToday}
      </p>
    </div>
  )
}
