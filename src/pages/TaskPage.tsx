import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PencilIcon, TrashIcon } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Button from '../components/Button'
import PomodoroTimer from '../components/PomodoroTimer'
import TaskDescription from '../components/TaskDescription'
import DueDateField from '../components/DueDateField'
import EstimateStepper from '../components/EstimateStepper'
import PrioritySelect from '../components/PrioritySelect'
import SubtaskList from '../components/SubtaskList'
import TitleEditor from '../components/TitleEditor'
import { SHEET } from '../components/sheet'
import { conceptById, conceptAddress } from '../cards/paths'
import { useLanguage } from '../language/languageContext'
import { dateAndTime } from '../lib/dates'
import { stepOfTask, goalOfStep } from '../goals/taskLink'
import { useGoals } from '../goals/goalsContext'
import { useActionsWithUndo } from '../tasks/undoContext'
import { useTasks } from '../tasks/TasksContext'
import type { Concept } from '../cards/paths'
import type { Task } from '../tasks/model'

const CARD = `${SHEET} p-4 sm:p-5`

function Details({ task }: { task: Task }) {
  const navigate = useNavigate()
  const { t, locale } = useLanguage()
  const {
    setTitle,
    setDescription,
    setPriority,
    setEstimate,
    setFocusMinutes,
    setDue,
    setRepeat,
    setStudy,
    addSubtask,
    toggleSubtask,
    removeSubtask,
    moveSubtask,
  } = useTasks()
  const { remove: removeTask } = useActionsWithUndo()
  const { goals } = useGoals()
  const [editing, setEditing] = useState(false)

  const concept = conceptById(stepOfTask(goals, task.stepId)?.conceptId ?? '')
  const study = (chosen: Concept) => navigate(conceptAddress(chosen, goalOfStep(goals, task.stepId)?.pathId))

  function remove() {
    navigate('/')
    removeTask(task.id)
  }

  return (
    <>
      <PageHeader
        action={
          !editing && (
            <Button
              variant="subtle"
              className="-mr-2 px-0 hover:bg-apagado"
              aria-label={t.tasks.editTitle}
              title={t.tasks.editTitle}
              onClick={() => setEditing(true)}
            >
              <PencilIcon className="h-5 w-5" aria-hidden="true" />
            </Button>
          )
        }
      >
        {task.title}
      </PageHeader>

      {editing && (
        <div className={CARD}>
          <TitleEditor
            title={task.title}
            onSave={(title) => {
              setTitle(task.id, title)
              setEditing(false)
            }}
            onCancel={() => setEditing(false)}
          />
        </div>
      )}

      {concept !== undefined && (
        <Button variant="primary" className="w-full" onClick={() => study(concept)}>
          {t.tasks.studyTopic}
        </Button>
      )}

      <TaskDescription
        description={task.description}
        onChange={(description) => setDescription(task.id, description)}
      />

      <div className={CARD}>
        <PomodoroTimer task={task} onMinutesChange={(minutes) => setFocusMinutes(task.id, minutes)} />
      </div>

      <div className={CARD}>
        <SubtaskList
          subtasks={task.subtasks}
          onAdd={(title) => addSubtask(task.id, title)}
          onToggle={(subId) => toggleSubtask(task.id, subId)}
          onRemove={(subId) => removeSubtask(task.id, subId)}
          onMove={(from, to) => moveSubtask(task.id, from, to)}
        />
      </div>

      <div className={`${CARD} space-y-4`}>
        <DueDateField
          dueDate={task.dueDate}
          repeat={task.repeat}
          onDueChange={(day) => setDue(task.id, day)}
          onRepeatChange={(repeat) => setRepeat(task.id, repeat)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <PrioritySelect priority={task.priority} onChange={(priority) => setPriority(task.id, priority)} />
          <EstimateStepper
            estimate={task.pomodorosEstimated}
            done={task.pomodorosDone}
            onChange={(value) => setEstimate(task.id, value)}
          />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="h-5 w-5 shrink-0 accent-folha"
            aria-describedby="about-study"
            checked={task.study}
            onChange={() => setStudy(task.id, !task.study)}
          />
          {t.tasks.studyTask}
        </label>
        <p id="about-study" className="!mt-0 text-sm text-tinta-fraca">
          {t.tasks.aboutStudy}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 px-1">
        <p className="text-sm text-tinta-fraca">{t.tasks.created(dateAndTime(task.createdAt, locale))}</p>
        <Button variant="danger" className="-mr-3" onClick={remove}>
          <TrashIcon className="h-5 w-5" aria-hidden="true" />
          {t.tasks.deleteTask}
        </Button>
      </div>
    </>
  )
}

export default function TaskPage() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const { id } = useParams()
  const { getTask } = useTasks()
  const task = getTask(id ?? '')

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        {task ? (
          <Details key={task.id} task={task} />
        ) : (
          <>
            <PageHeader>{t.tasks.notFound}</PageHeader>
            <Button variant="primary" className="w-full" onClick={() => navigate('/')}>
              {t.tasks.backToList}
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
