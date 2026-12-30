import { StrictMode } from 'react'
import type { ComponentProps, ComponentType } from 'react'
import type PomodoroTimer from '@/components/PomodoroTimer'
import { render } from '@testing-library/react'
import { PomodoroProvider } from '@/pomodoro/PomodoroProvider'
import { SoundProvider } from '@/sounds/SoundProvider'
import { TasksProvider, useTasks } from '@/tasks/TasksContext'
import type { Alerts } from '@/pomodoro/alerts'
import type { Task } from '@/tasks/model'

type Props = ComponentProps<typeof PomodoroTimer>

export function renderComTimer(Componente: ComponentType<Props>, task: Task, alerts?: Alerts) {
  localStorage.clear()
  localStorage.setItem('tasks', JSON.stringify([task]))
  const ComTarefa = () => <Componente task={useTasks().getTask(task.id)!} onMinutesChange={() => {}} />
  return render(
    <StrictMode>
      <TasksProvider>
        <PomodoroProvider alerts={alerts}>
          <SoundProvider>
            <ComTarefa />
          </SoundProvider>
        </PomodoroProvider>
      </TasksProvider>
    </StrictMode>,
  )
}
