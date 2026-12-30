import Tasks from '../components/Tasks'
import AddTask from '../components/AddTask'
import EmAndamento from '../components/EmAndamento'
import BarraDoApp from '../components/BarraDoApp'
import Title from '../components/Title'
import { useCartoesDoDia } from '../cards/useCartoesDoDia'
import { REVISAO } from '../focos/revisao'
import { useNow } from '../hooks/useNow'
import { weekdayAndDate, localDay } from '../lib/dates'
import { metaDaEtapa } from '../metas/ligacao'
import { useMetas } from '../metas/metasContexto'
import { timerDe } from '../pomodoro/timers'
import { useTimers } from '../pomodoro/usePomodoro'
import { useAcoesComDesfazer } from '../tasks/desfazerContexto'
import { useTasks } from '../tasks/TasksContext'

function HomePage() {
  const { tasks, getTask, addTask, toggleTask } = useTasks()
  const { planejar } = useAcoesComDesfazer()
  const { timers } = useTimers()
  const { metas } = useMetas()
  const today = localDay(useNow())
  const emAndamento = timers.ativa === REVISAO.id ? REVISAO : getTask(timers.ativa)
  const paraRevisar = useCartoesDoDia(today)

  function andamentoDe(id) {
    if (id !== emAndamento?.id) return null
    return timerDe(timers, id).rodando ? 'rodando' : 'pausada'
  }

  return (
    <div
      className={`grid min-h-screen grid-cols-[minmax(0,500px)] content-start items-start justify-center gap-4 px-4 pt-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_500px_minmax(0,1fr)] lg:pb-8 ${
        emAndamento ? 'pb-60' : 'pb-8'
      }`}
    >
      <div className="space-y-5 lg:col-start-2">
        <BarraDoApp />
        <Title>{weekdayAndDate(today)}</Title>
        <AddTask today={today} onTaskSubmit={addTask} />
        <Tasks
          tasks={tasks}
          paraRevisar={paraRevisar}
          andamentoDe={andamentoDe}
          metaDe={({ stepId }) => metaDaEtapa(metas, stepId)?.nome}
          onTaskClick={toggleTask}
          onPlan={planejar}
        />
      </div>
      {emAndamento && <EmAndamento task={emAndamento} />}
    </div>
  )
}

export default HomePage
