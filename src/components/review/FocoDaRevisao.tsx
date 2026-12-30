import { TimerIcon } from 'lucide-react'
import Button from '../Button'
import { REVIEW } from '../../focuses/reviewFocus'
import { timerStatus } from '../../pomodoro/notices'
import { formatMmSs, notStarted, startLabel } from '../../pomodoro/pomodoro'
import { usePomodoro } from '../../pomodoro/usePomodoro'

export default function FocoDaRevisao() {
  const { state, restanteMs, start, pause, endSession } = usePomodoro(REVIEW)
  const focused = state.periodo === 'foco'

  return (
    <section aria-label="Focus timer" className="flex min-h-10 flex-wrap items-center gap-x-3 text-sm">
      {focused && notStarted(state) ? (
        <Button variante="discreto" className="-ml-2 px-3 hover:bg-apagado" onClick={start}>
          <TimerIcon className="h-4 w-4" aria-hidden="true" />
          Focus for {state.minutos} min
        </Button>
      ) : (
        <>
          <p role="timer" className="pl-1 text-base font-semibold tabular-nums">
            {formatMmSs(restanteMs)}
          </p>
          <p className="flex-1 text-tinta-fraca">{timerStatus(state)}</p>
          <div className="flex gap-1">
            <Button variante="discreto" className="px-3 hover:bg-apagado" onClick={state.rodando ? pause : start}>
              {state.rodando ? 'Pause' : startLabel(state)}
            </Button>
            <Button variante="discreto" className="px-3 hover:bg-apagado" onClick={endSession}>
              {focused ? 'End focus' : 'End break'}
            </Button>
          </div>
        </>
      )}
    </section>
  )
}
