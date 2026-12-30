import Button from './Button'
import DuracaoDoFoco from './DuracaoDoFoco'
import SomDoFoco from './SomDoFoco'
import Tracos from './Tracos'
import { timerStatus } from '../pomodoro/notices'
import { sessionMessage } from '../pomodoro/messages'
import { durationOf, formatMmSs, notStarted, currentStep, startLabel } from '../pomodoro/pomodoro'
import { usePomodoro } from '../pomodoro/usePomodoro'
import type { FocusMinutes } from '../pomodoro/pomodoro'
import type { Task } from '../tasks/model'

const emTelaDeToque = () => window.matchMedia?.('(pointer: coarse)').matches ?? false

type Props = { task: Task; onMinutesChange: (minutos: FocusMinutes) => void }

export default function PomodoroTimer({ task, onMinutesChange }: Props) {
  const { state, restanteMs, start, pause, reset, skip, backToFocus } = usePomodoro(task)
  const concluida = task.iscompleted
  const focused = state.periodo === 'foco'
  const stopped = notStarted(state)

  return (
    <section aria-label="Focus timer">
      <p role="timer" className="text-6xl font-semibold leading-none tabular-nums tracking-tight">
        {formatMmSs(restanteMs)}
      </p>
      <div className="mb-5 mt-2 flex items-baseline justify-between gap-3 text-sm text-tinta-fraca">
        <p>{timerStatus(state)}</p>
        <p className="shrink-0">
          {task.pomodorosDone} of {task.pomodorosEstimated} pomodoros
        </p>
      </div>

      <Tracos duracaoMs={durationOf(state)} restanteMs={restanteMs} tom={focused ? 'foco' : 'rest'} />

      {focused && stopped && !concluida && <DuracaoDoFoco minutos={task.focusMinutes} onChange={onMinutesChange} />}

      <p className="mt-4 break-words">Now: {currentStep(task)}</p>
      {!concluida && (
        <p aria-live="polite" className="mt-1 text-sm text-tinta-fraca">
          {sessionMessage(state, { touch: emTelaDeToque(), study: task.study })}
        </p>
      )}

      <div className="mt-4 flex gap-2">
        {state.rodando ? (
          <Button variante="principal" className="min-h-12 flex-1" onClick={pause}>
            Pause
          </Button>
        ) : (
          <Button
            variante={focused ? 'foco' : 'principal'}
            className="min-h-12 flex-1"
            disabled={concluida}
            onClick={start}
          >
            {startLabel(state)}
          </Button>
        )}
        {!stopped && (
          <Button className="min-h-12 flex-1" disabled={concluida} onClick={reset}>
            Restart
          </Button>
        )}
      </div>

      <Button
        variante="discreto"
        className="mt-1 w-full text-sm"
        disabled={concluida}
        onClick={focused ? skip : backToFocus}
      >
        {focused ? 'Skip to break' : 'Back to focus'}
      </Button>

      {focused && !concluida && <SomDoFoco />}

      {concluida && (
        <p className="mt-2 text-sm text-tinta-fraca">Task completed. Reopen it in the list to use the timer.</p>
      )}
    </section>
  )
}
