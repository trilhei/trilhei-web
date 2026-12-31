import NotSavedNotice from './components/NotSavedNotice'
import NewVersionNotice from './components/NewVersionNotice'
import TestSiteNotice from './components/TestSiteNotice'
import { GoalsProvider } from './goals/GoalsProvider'
import { PomodoroProvider } from './pomodoro/PomodoroProvider'
import { SoundProvider } from './sounds/SoundProvider'
import { UndoProvider } from './tasks/UndoProvider'
import { TasksProvider } from './tasks/TasksContext'
import { ThemeProvider } from './theme/ThemeProvider'
import type { ComponentProps } from 'react'
import type { ProviderProps } from './tasks/TasksContext'

type Props = ProviderProps &
  Pick<ComponentProps<typeof PomodoroProvider>, 'alerts'> &
  Pick<ComponentProps<typeof SoundProvider>, 'player'>

export function AppProviders({ storage, alerts, player, children }: Props) {
  return (
    <ThemeProvider storage={storage}>
      <TasksProvider storage={storage}>
        <GoalsProvider storage={storage}>
          <PomodoroProvider storage={storage} alerts={alerts}>
            <SoundProvider storage={storage} player={player}>
              <TestSiteNotice />
              <NotSavedNotice />
              <NewVersionNotice />
              <UndoProvider>{children}</UndoProvider>
            </SoundProvider>
          </PomodoroProvider>
        </GoalsProvider>
      </TasksProvider>
    </ThemeProvider>
  )
}
