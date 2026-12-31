import InlineOptions from '../InlineOptions'
import { PERIODS, endOfPeriod } from '../../goals/model'
import { useLanguage } from '../../language/languageContext'
import { shortDate } from './labels'
import type { InlineOption } from '../InlineOptions'
import type { GoalPeriod } from '../../goals/model'
import type { Texts } from '../../language/en'

function endOptions(period: GoalPeriod, end: string, today: string, t: Texts, locale: string) {
  const options: InlineOption<string>[] = [
    { name: t.goals.thisPeriod[period], value: endOfPeriod(period, false, today) },
    { name: t.goals.nextPeriod[period], value: endOfPeriod(period, true, today) },
  ].map(({ name, value }) => ({
    value,
    description: t.goals.periodUntil(name, shortDate(value, today, locale)),
    label: (
      <span>
        {name}
        <span className="block text-xs font-normal">{t.goals.untilDate(shortDate(value, today, locale))}</span>
      </span>
    ),
  }))
  // Um período que já passou continua à vista, para que editar o nome não o troque sem querer
  if (options.some(({ value }) => value === end)) return options
  const previous = t.goals.until(shortDate(end, today, locale))
  return [{ value: end, label: previous, description: previous }, ...options]
}

type Props = {
  period: GoalPeriod
  end: string
  today: string
  onChange: (choice: { period: GoalPeriod; end: string }) => void
}

export default function PeriodPicker({ period, end, today, onChange }: Props) {
  const { t, locale } = useLanguage()
  return (
    <fieldset className="min-w-0 space-y-2 text-sm">
      <legend className="mb-1 font-medium text-tinta-fraca">{t.goals.period}</legend>
      <InlineOptions
        name="period"
        options={PERIODS.map((value) => ({ value, label: t.goals.periods[value] }))}
        value={period}
        onChange={(newItem) => onChange({ period: newItem, end: endOfPeriod(newItem, false, today) })}
      />
      <InlineOptions
        name="end"
        options={endOptions(period, end, today, t, locale)}
        value={end}
        onChange={(newItem) => onChange({ period, end: newItem })}
      />
    </fieldset>
  )
}
