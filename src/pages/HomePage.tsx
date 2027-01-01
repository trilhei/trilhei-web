import Tasks from '../components/Tasks'
import AddTask from '../components/AddTask'
import BringData from '../components/BringData'
import InProgress from '../components/InProgress'
import AppBar from '../components/AppBar'
import Title from '../components/Title'
import { useDailyCards } from '../cards/useDailyCards'
import { useDailyExercises } from '../exercises/useDailyExercises'
import { REVIEW } from '../focuses/reviewFocus'
import { useNow } from '../hooks/useNow'
import { useLanguage } from '../language/languageContext'
import { capitalized, weekdayAndDate, localDay } from '../lib/dates'
import { goalOfStep } from '../goals/taskLink'
import { useGoals } from '../goals/goalsContext'
import { timerOf } from '../pomodoro/timers'
import { useTimers } from '../pomodoro/usePomodoro'
import { useActionsWithUndo } from '../tasks/undoContext'
import { useTasks } from '../tasks/TasksContext'

function HomePage() {
  const { locale } = useLanguage()
  const { tasks, getTask, addTask, toggleTask } = useTasks()
  const { plan } = useActionsWithUndo()
  const { timers } = useTimers()
  const { goals } = useGoals()
  const today = localDay(useNow())
  const inProgress = timers.active === REVIEW.id ? REVIEW : getTask(timers.active ?? '')
  const dueCount = useDailyCards(today)
  const dueBlanks = useDailyExercises(today)

  function progressOf(id: string) {
    if (id !== inProgress?.id) return null
    return timerOf(timers, id).running ? 'running' : 'paused'
  }

  return (
    <div
      className={`grid min-h-screen grid-cols-[minmax(0,500px)] content-start items-start justify-center gap-4 px-4 pt-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_500px_minmax(0,1fr)] lg:pb-8 ${
        inProgress ? 'pb-60' : 'pb-8'
      }`}
    >
      <div className="space-y-5 lg:col-start-2">
        <AppBar />
        <Title>{capitalized(weekdayAndDate(today, locale))}</Title>
        <AddTask today={today} onTaskSubmit={addTask} />
        <BringData>
          <Tasks
            tasks={tasks}
            dueCount={dueCount}
            dueBlanks={dueBlanks}
            progressOf={progressOf}
            goalOf={({ stepId }) => goalOfStep(goals, stepId)?.name ?? null}
            onTaskClick={toggleTask}
            onPlan={plan}
          />
        </BringData>
      </div>
      {inProgress && <InProgress task={inProgress} />}
    </div>
  )
}

export default HomePage
