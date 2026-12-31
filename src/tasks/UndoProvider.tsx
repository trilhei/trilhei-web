import { useEffect, useState } from 'react'
import ReviewDialog from '../components/ReviewDialog'
import { yearIfDifferent, localDay, monthAndDay, addDays } from '../lib/dates'
import { useLanguage } from '../language/languageContext'
import { optionOf } from '../language/languages'
import { useTimers } from '../pomodoro/usePomodoro'
import { UndoContext } from './undoContext'
import { inSection } from './planning'
import { reviewOptions } from './review'
import { useTasks } from './TasksContext'
import type { ReactNode } from 'react'
import type { ReviewInterval } from '../cards/schedule'
import type { Texts } from '../language/en'
import type { DaySection, Neighbors } from './planning'

// O texto e o botão ficam no idioma em que o aviso apareceu, e `lang` diz qual é ao leitor de tela
type Notice = { text: string; button: string; lang: string; undo: () => void }

const UNDO_TIME_MS = 8_000

function reviewSetText(days: number, t: Texts, locale: string) {
  if (days === 1) return t.tasks.reviewSetForTomorrow
  const today = localDay(Date.now())
  const day = addDays(today, days)
  return t.tasks.reviewSetFor(`${monthAndDay(day, locale)}${yearIfDifferent(day, today, locale)}`)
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
  const { t, language, locale } = useLanguage()
  const { keep, restore } = useTimers()
  const [notice, setNotice] = useState<Notice | null>(null)

  useEffect(() => {
    if (notice === null) return undefined
    const id = setTimeout(() => setNotice(null), UNDO_TIME_MS)
    return () => clearTimeout(id)
  }, [notice])

  const offerUndo = (text: string, undo: () => void) =>
    setNotice({ text, button: t.common.undo, lang: optionOf(language).lang, undo })

  function remove(id: string) {
    const index = tasks.findIndex((task) => task.id === id)
    const task = tasks[index]
    if (task === undefined) return
    const timer = keep(id)
    offerUndo(t.tasks.deleted, () => {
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
    if (postponed) offerUndo(t.tasks.movedToTomorrow, () => unplanTask(task, index))
    planTask(id, section, neighbors)
  }

  const studied = completedStudy === null ? undefined : getTask(completedStudy)
  const cardReviews = studied?.completed ? reviewOptions(studied) : []

  function review(days: ReviewInterval) {
    if (studied === undefined) return
    const id = addReview(studied.id, days, t)
    closeCompletedStudy()
    offerUndo(reviewSetText(days, t, locale), () => removeTask(id))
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
          <div
            lang={notice.lang === optionOf(language).lang ? undefined : notice.lang}
            className="pointer-events-auto flex items-center gap-4 rounded-2xl bg-painel py-2 pl-4 pr-2 text-sm text-painel-texto shadow-xl"
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={undo}
              className="min-h-10 rounded-xl bg-painel-texto px-4 font-semibold text-painel transition-colors hover:bg-painel-fraco focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-painel-texto"
            >
              {notice.button}
            </button>
          </div>
        )}
        {studied !== undefined && cardReviews.length > 0 && (
          <ReviewDialog key={studied.id} options={cardReviews} onChoose={review} onClose={closeCompletedStudy} />
        )}
      </div>
    </UndoContext.Provider>
  )
}
