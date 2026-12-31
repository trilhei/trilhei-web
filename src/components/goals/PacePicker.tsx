import InlineOptions from '../InlineOptions'
import type { Pace } from '../../goals/model'

const DAYS: [day: number, name: string][] = [
  [1, 'Mon'],
  [2, 'Tue'],
  [3, 'Wed'],
  [4, 'Thu'],
  [5, 'Fri'],
  [6, 'Sat'],
  [0, 'Sun'],
]
const COUNTS = [
  { value: 0, label: 'None', description: 'No daily pace' },
  { value: 1, label: 1, description: '1 step' },
  { value: 2, label: 2, description: '2 steps' },
  { value: 3, label: 3, description: '3 steps' },
]

type Props = { perDay: number; days: number[]; onChange: (pace: Pace) => void }

export default function PacePicker({ perDay, days, onChange }: Props) {
  const changeDay = (day: number) =>
    onChange({ perDay, days: days.includes(day) ? days.filter((other) => other !== day) : [...days, day] })

  return (
    <div className="space-y-3 text-sm">
      <fieldset className="min-w-0">
        <legend className="mb-1 font-medium text-tinta-fraca">Steps per day</legend>
        <InlineOptions
          name="perDay"
          options={COUNTS}
          value={perDay}
          onChange={(newItem) => onChange({ perDay: newItem, days })}
        />
      </fieldset>
      {perDay > 0 && (
        <fieldset className="min-w-0">
          <legend className="mb-1 font-medium text-tinta-fraca">Days</legend>
          <div className="grid grid-cols-7 gap-0.5 rounded-xl bg-fundo p-1">
            {DAYS.map(([day, name]) => (
              <label key={day} className="relative cursor-pointer">
                <input
                  type="checkbox"
                  aria-label={name}
                  checked={days.includes(day)}
                  onChange={() => changeDay(day)}
                  className="peer sr-only"
                />
                <span className="flex min-h-10 items-center justify-center rounded-lg font-medium transition-colors hover:bg-apagado peer-checked:bg-destaque peer-checked:text-sobre peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-tinta">
                  {name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <p aria-live="polite" className="text-tinta-fraca">
        {perDay > 0 && days.length > 0
          ? 'The next step goes to Today on these days.'
          : 'Steps will not go to Today by themselves.'}
      </p>
    </div>
  )
}
