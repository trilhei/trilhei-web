import { useLanguage } from '../language/languageContext'
import { FOCUS_MINUTES } from '../pomodoro/pomodoro'
import InlineOptions from './InlineOptions'
import type { FocusMinutes } from '../pomodoro/pomodoro'

type Props = { minutes: FocusMinutes; onChange: (minutes: FocusMinutes) => void }

export default function FocusLength({ minutes, onChange }: Props) {
  const { t } = useLanguage()
  const options = FOCUS_MINUTES.map((value) => ({ value, label: value, description: t.focus.minutes(value) }))

  return (
    <fieldset className="mt-4 min-w-0">
      <legend className="sr-only">{t.focus.focusMinutes}</legend>
      <InlineOptions name="duration" options={options} value={minutes} onChange={onChange} />
    </fieldset>
  )
}
