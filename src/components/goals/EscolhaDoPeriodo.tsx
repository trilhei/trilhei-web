import OpcoesEmLinha from '../OpcoesEmLinha'
import { fimDoPeriodo } from '../../goals/model'
import { dataCurta } from './rotulos'
import type { InlineOption } from '../OpcoesEmLinha'
import type { GoalPeriod } from '../../goals/model'

const PERIODS: InlineOption<GoalPeriod>[] = [
  { value: 'semana', label: 'Week' },
  { value: 'mes', label: 'Month' },
  { value: 'ano', label: 'Year' },
]
const NAMES: Record<GoalPeriod, string> = { semana: 'week', mes: 'month', ano: 'year' }

function opcoesDeFim(periodo: GoalPeriod, end: string, today: string) {
  const options: InlineOption<string>[] = [
    { nome: `This ${NAMES[periodo]}`, value: fimDoPeriodo(periodo, false, today) },
    { nome: `Next ${NAMES[periodo]}`, value: fimDoPeriodo(periodo, true, today) },
  ].map(({ nome, value }) => ({
    value,
    description: `${nome}, until ${dataCurta(value, today)}`,
    label: (
      <span>
        {nome}
        <span className="block text-xs font-normal">until {dataCurta(value, today)}</span>
      </span>
    ),
  }))
  // O período que já passou continua à vista, para uma edição do nome não o trocar sem querer
  if (options.some(({ value }) => value === end)) return options
  const previous = `Until ${dataCurta(end, today)}`
  return [{ value: end, label: previous, description: previous }, ...options]
}

type Props = {
  periodo: GoalPeriod
  end: string
  today: string
  onChange: (choice: { periodo: GoalPeriod; end: string }) => void
}

export default function EscolhaDoPeriodo({ periodo, end, today, onChange }: Props) {
  return (
    <fieldset className="min-w-0 space-y-2 text-sm">
      <legend className="mb-1 font-medium text-tinta-fraca">Period</legend>
      <OpcoesEmLinha
        nome="periodo"
        options={PERIODS}
        value={periodo}
        onChange={(newItem) => onChange({ periodo: newItem, end: fimDoPeriodo(newItem, false, today) })}
      />
      <OpcoesEmLinha
        nome="end"
        options={opcoesDeFim(periodo, end, today)}
        value={end}
        onChange={(newItem) => onChange({ periodo, end: newItem })}
      />
    </fieldset>
  )
}
