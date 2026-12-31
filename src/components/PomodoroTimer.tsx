import Button from './Button'
import FocusLength from './FocusLength'
import BackgroundNoise from './BackgroundNoise'
import Ticks from './Ticks'
import { timerStatus } from '../pomodoro/notices'
import { sessionMessage } from '../pomodoro/messages'
import { durationOf, formatMmSs, notStarted, currentStep, startLabel } from '../pomodoro/pomodoro'
import { usePomodoro } from '../pomodoro/usePomodoro'
import type { FocusMinutes } from '../pomodoro/pomodoro'
import type { Task } from '../tasks/model'

const onTouchScreen = () => window.matchMedia?.('(pointer: coarse)').matches ?? false

type Props = { task: Task; onMinutesChange: (minutes: FocusMinutes) => void }

export default function PomodoroTimer({ task, onMinutesChange }: Props) {
  const { state, remainingMs, start, pause, reset, skip, backToFocus } = usePomodoro(task)
  const completed = task.completed
  const focused = state.period === 'focus'
  const stopped = notStarted(state)

  return (
    <section aria-label="Focus timer">
      <p role="timer" className="text-6xl font-semibold leading-none tabular-nums tracking-tight">
        {formatMmSs(remainingMs)}
      </p>
      <div className="mb-5 mt-2 flex items-baseline justify-between gap-3 text-sm text-tinta-fraca">
        <p>{timerStatus(state)}</p>
        <p className="shrink-0">
          {task.pomodorosDone} of {task.pomodorosEstimated} pomodoros
        </p>
      </div>

      <Ticks durationMs={durationOf(state)} remainingMs={remainingMs} tone={focused ? 'focus' : 'rest'} />

      {focused && stopped && !completed && <FocusLength minutes={task.focusMinutes} onChange={onMinutesChange} />}

      <p className="mt-4 break-words">Now: {currentStep(task)}</p>
      {!completed && (
        <p aria-live="polite" className="mt-1 text-sm text-tinta-fraca">
          {sessionMessage(state, { touch: onTouchScreen(), study: task.study })}
        </p>
      )}

      <div className="mt-4 flex gap-2">
        {state.running ? (
          <Button variant="primary" className="min-h-12 flex-1" onClick={pause}>
            Pause
          </Button>
        ) : (
          <Button
            variant={focused ? 'focus' : 'primary'}
            className="min-h-12 flex-1"
            disabled={completed}
            onClick={start}
          >
            {startLabel(state)}
          </Button>
        )}
        {!stopped && (
          <Button className="min-h-12 flex-1" disabled={completed} onClick={reset}>
            Restart
          </Button>
        )}
      </div>

      <Button
        variant="subtle"
        className="mt-1 w-full text-sm"
        disabled={completed}
        onClick={focused ? skip : backToFocus}
      >
        {focused ? 'Skip to break' : 'Back to focus'}
      </Button>

      {focused && !completed && <BackgroundNoise />}

      {completed && (
        <p className="mt-2 text-sm text-tinta-fraca">Task completed. Reopen it in the list to use the timer.</p>
      )}
    </section>
  )
}
