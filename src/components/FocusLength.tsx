import { FOCUS_MINUTES } from '../pomodoro/pomodoro'
import InlineOptions from './InlineOptions'
import type { FocusMinutes } from '../pomodoro/pomodoro'

const OPTIONS = FOCUS_MINUTES.map((minutos) => ({
  value: minutos,
  label: minutos,
  description: `${minutos} minutes`,
}))

type Props = { minutos: FocusMinutes; onChange: (minutos: FocusMinutes) => void }

export default function FocusLength({ minutos, onChange }: Props) {
  return (
    <fieldset className="mt-4 min-w-0">
      <legend className="sr-only">Focus minutes</legend>
      <InlineOptions nome="duration" options={OPTIONS} value={minutos} onChange={onChange} />
    </fieldset>
  )
}
