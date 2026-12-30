import InlineOptions from '../InlineOptions'
import { fimDoPeriodo } from '../../goals/model'
import { shortDate } from './labels'
import type { InlineOption } from '../InlineOptions'
import type { GoalPeriod } from '../../goals/model'

const PERIODS: InlineOption<GoalPeriod>[] = [
  { value: 'semana', label: 'Week' },
  { value: 'mes', label: 'Month' },
  { value: 'ano', label: 'Year' },
]
const NAMES: Record<GoalPeriod, string> = { semana: 'week', mes: 'month', ano: 'year' }

function endOptions(periodo: GoalPeriod, end: string, today: string) {
  const options: InlineOption<string>[] = [
    { nome: `This ${NAMES[periodo]}`, value: fimDoPeriodo(periodo, false, today) },
    { nome: `Next ${NAMES[periodo]}`, value: fimDoPeriodo(periodo, true, today) },
  ].map(({ nome, value }) => ({
    value,
    description: `${nome}, until ${shortDate(value, today)}`,
    label: (
      <span>
        {nome}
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
  periodo: GoalPeriod
  end: string
  today: string
  onChange: (choice: { periodo: GoalPeriod; end: string }) => void
}

export default function PeriodPicker({ periodo, end, today, onChange }: Props) {
  return (
    <fieldset className="min-w-0 space-y-2 text-sm">
      <legend className="mb-1 font-medium text-tinta-fraca">Period</legend>
      <InlineOptions
        nome="periodo"
        options={PERIODS}
        value={periodo}
        onChange={(newItem) => onChange({ periodo: newItem, end: fimDoPeriodo(newItem, false, today) })}
      />
      <InlineOptions
        nome="end"
        options={endOptions(periodo, end, today)}
        value={end}
        onChange={(newItem) => onChange({ periodo, end: newItem })}
      />
    </fieldset>
  )
}
