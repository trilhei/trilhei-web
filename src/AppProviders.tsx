import AvisoNaoSalvo from './components/AvisoNaoSalvo'
import AvisoNovaVersao from './components/AvisoNovaVersao'
import TestSiteNotice from './components/TestSiteNotice'
import { MetasProvider } from './metas/MetasProvider'
import { PomodoroProvider } from './pomodoro/PomodoroProvider'
import { SomProvider } from './sons/SomProvider'
import { DesfazerProvider } from './tasks/DesfazerProvider'
import { TasksProvider } from './tasks/TasksContext'
import { TemaProvider } from './tema/TemaProvider'
import type { ComponentProps } from 'react'
import type { ProviderProps } from './tasks/TasksContext'

type Props = ProviderProps &
  Pick<ComponentProps<typeof PomodoroProvider>, 'alertas'> &
  Pick<ComponentProps<typeof SomProvider>, 'tocador'>

export function AppProviders({ storage, alertas, tocador, children }: Props) {
  return (
    <TemaProvider storage={storage}>
      <TasksProvider storage={storage}>
        <MetasProvider storage={storage}>
          <PomodoroProvider storage={storage} alertas={alertas}>
            <SomProvider storage={storage} tocador={tocador}>
              <TestSiteNotice />
              <AvisoNaoSalvo />
              <AvisoNovaVersao />
              <DesfazerProvider>{children}</DesfazerProvider>
            </SomProvider>
          </PomodoroProvider>
        </MetasProvider>
      </TasksProvider>
    </TemaProvider>
  )
}
