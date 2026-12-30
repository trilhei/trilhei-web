import { FOCUS_MINUTES } from '../pomodoro/pomodoro'
import OpcoesEmLinha from './OpcoesEmLinha'
import type { FocusMinutes } from '../pomodoro/pomodoro'

const OPCOES = FOCUS_MINUTES.map((minutos) => ({
  value: minutos,
  label: minutos,
  description: `${minutos} minutes`,
}))

type Props = { minutos: FocusMinutes; onChange: (minutos: FocusMinutes) => void }

export default function DuracaoDoFoco({ minutos, onChange }: Props) {
  return (
    <fieldset className="mt-4 min-w-0">
      <legend className="sr-only">Focus minutes</legend>
      <OpcoesEmLinha nome="duration" options={OPCOES} value={minutos} onChange={onChange} />
    </fieldset>
  )
}
