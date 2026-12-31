import { FOCUS_MINUTES } from '../pomodoro/pomodoro'
import InlineOptions from './InlineOptions'
import type { FocusMinutes } from '../pomodoro/pomodoro'

const OPTIONS = FOCUS_MINUTES.map((minutes) => ({
  value: minutes,
  label: minutes,
  description: `${minutes} minutes`,
}))

type Props = { minutes: FocusMinutes; onChange: (minutes: FocusMinutes) => void }

export default function FocusLength({ minutes, onChange }: Props) {
  return (
    <fieldset className="mt-4 min-w-0">
      <legend className="sr-only">Focus minutes</legend>
      <InlineOptions name="duration" options={OPTIONS} value={minutes} onChange={onChange} />
    </fieldset>
  )
}
