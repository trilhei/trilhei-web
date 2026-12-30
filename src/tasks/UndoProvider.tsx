import { useEffect, useState } from 'react'
import ReviewDialog from '../components/PerguntaDeRevisao'
import { yearIfDifferent, localDay, monthAndDay, addDays } from '../lib/dates'
import { useTimers } from '../pomodoro/usePomodoro'
import { UndoContext } from './undoContext'
import { inSection } from './planning'
import { reviewOptions } from './review'
import { useTasks } from './TasksContext'
import type { ReactNode } from 'react'
import type { ReviewInterval } from '../cards/schedule'
import type { DaySection, Neighbors } from './planning'

const UNDO_TIME_MS = 8_000

function whenItIs(dias: number) {
  if (dias === 1) return 'tomorrow'
  const today = localDay(Date.now())
  const day = addDays(today, dias)
  return `${monthAndDay(day)}${yearIfDifferent(day, today)}`
}

export function UndoProvider({ children }: { children: ReactNode }) {
  const {
    tasks,
    getTask,
    removeTask,
    restoreTask,
    planTask,
    unplanTask,
    addReview,
    completedStudy,
    closeCompletedStudy,
  } = useTasks()
  const { keep, restore } = useTimers()
  const [notice, setNotice] = useState<{ texto: string; undo: () => void } | null>(null)

  useEffect(() => {
    if (notice === null) return undefined
    const id = setTimeout(() => setNotice(null), UNDO_TIME_MS)
    return () => clearTimeout(id)
  }, [notice])

  const offerUndo = (texto: string, undo: () => void) => setNotice({ texto, undo })

  function remove(id: string) {
    const index = tasks.findIndex((task) => task.id === id)
    const task = tasks[index]
    if (task === undefined) return
    const timer = keep(id)
    offerUndo('Task deleted', () => {
      restoreTask(task, index)
      restore(id, timer)
    })
    removeTask(id)
  }

  function plan(id: string, section: DaySection, neighbors?: Neighbors) {
    const index = tasks.findIndex((task) => task.id === id)
    const task = tasks[index]
    if (task === undefined) return
    const postponed = inSection(task, section, localDay(Date.now())).dueDate !== task.dueDate
    if (postponed) offerUndo('Moved to tomorrow', () => unplanTask(task, index))
    planTask(id, section, neighbors)
  }

  const studied = completedStudy === null ? undefined : getTask(completedStudy)
  const revisoes = studied?.iscompleted ? reviewOptions(studied) : []

  function review(dias: ReviewInterval) {
    if (studied === undefined) return
    const id = addReview(studied.id, dias)
    closeCompletedStudy()
    offerUndo(`Review set for ${whenItIs(dias)}`, () => removeTask(id))
  }

  function undo() {
    notice?.undo()
    setNotice(null)
  }

  return (
    <UndoContext.Provider value={{ remove, plan, offerUndo }}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-3 top-3 z-30 flex flex-col items-center gap-2">
        {notice && (
          <div className="pointer-events-auto flex items-center gap-4 rounded-2xl bg-painel py-2 pl-4 pr-2 text-sm text-painel-texto shadow-xl">
            <span>{notice.texto}</span>
            <button
              type="button"
              onClick={undo}
              className="min-h-10 rounded-xl bg-painel-texto px-4 font-semibold text-painel transition-colors hover:bg-painel-fraco focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-painel-texto"
            >
              Undo
            </button>
          </div>
        )}
        {studied !== undefined && revisoes.length > 0 && (
          <ReviewDialog key={studied.id} options={revisoes} onChoose={review} onClose={closeCompletedStudy} />
        )}
      </div>
    </UndoContext.Provider>
  )
}
