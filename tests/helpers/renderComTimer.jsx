import { StrictMode } from 'react'
import { render } from '@testing-library/react'
import { PomodoroProvider } from '@/pomodoro/PomodoroProvider'
import { SoundProvider } from '@/sounds/SoundProvider'
import { TasksProvider, useTasks } from '@/tasks/TasksContext'

export function renderComTimer(Componente, task, alerts) {
  localStorage.clear()
  localStorage.setItem('tasks', JSON.stringify([task]))
  const ComTarefa = () => <Componente task={useTasks().getTask(task.id)} />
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
