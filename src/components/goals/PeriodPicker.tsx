import InlineOptions from '../InlineOptions'
import { endOfPeriod } from '../../goals/model'
import { shortDate } from './labels'
import type { InlineOption } from '../InlineOptions'
import type { GoalPeriod } from '../../goals/model'

const PERIODS: InlineOption<GoalPeriod>[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
]
const NAMES: Record<GoalPeriod, string> = { week: 'week', month: 'month', year: 'year' }

function endOptions(period: GoalPeriod, end: string, today: string) {
  const options: InlineOption<string>[] = [
    { name: `This ${NAMES[period]}`, value: endOfPeriod(period, false, today) },
    { name: `Next ${NAMES[period]}`, value: endOfPeriod(period, true, today) },
  ].map(({ name, value }) => ({
    value,
    description: `${name}, until ${shortDate(value, today)}`,
    label: (
      <span>
        {name}
        <span className="block text-xs font-normal">until {shortDate(value, today)}</span>
      </span>
    ),
  }))
  // A period that has passed stays in view, so editing the name does not change it by accident
  if (options.some(({ value }) => value === end)) return options
  const previous = `Until ${shortDate(end, today)}`
  return [{ value: end, label: previous, description: previous }, ...options]
}

type Props = {
  period: GoalPeriod
  end: string
  today: string
  onChange: (choice: { period: GoalPeriod; end: string }) => void
}

export default function PeriodPicker({ period, end, today, onChange }: Props) {
  return (
    <fieldset className="min-w-0 space-y-2 text-sm">
      <legend className="mb-1 font-medium text-tinta-fraca">Period</legend>
      <InlineOptions
        name="period"
        options={PERIODS}
        value={period}
        onChange={(newItem) => onChange({ period: newItem, end: endOfPeriod(newItem, false, today) })}
      />
      <InlineOptions
        name="end"
        options={endOptions(period, end, today)}
        value={end}
        onChange={(newItem) => onChange({ period, end: newItem })}
      />
    </fieldset>
  )
}
