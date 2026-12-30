import { createBackup } from './backup'
import { announceImport } from './importEvent'
import { mergeCards, mergePreferences } from '../cards/model'
import {
  addAnswers,
  addReviews,
  loadAnswers,
  loadCards,
  loadPreferences,
  loadReviews,
  saveCards,
  savePreferences,
} from '../cards/storage'
import { addFocuses, loadFocuses } from '../focuses/storage'
import { useGoals } from '../goals/goalsContext'
import { saveGoalsBackup } from '../goals/storage'
import { saveBackup } from '../tasks/storage'
import { useTasks } from '../tasks/TasksContext'
import type { ReadBackup } from './backup'
import type { Card } from '../cards/model'
import type { TextStorage } from '../lib/textStorage'
import type { ImportMode } from '../tasks/tasksReducer'

export type ImportResult = 'imported' | 'without-reviews' | 'nothing-changed'

// No card is deleted. For the same id, Merge keeps the text on the device and Replace uses the one in the backup
function importCards(storage: TextStorage, cards: Card[], mode: ImportMode) {
  const currentItems = loadCards(storage)
  const merged = mergeCards(currentItems, cards)
  return saveCards(storage, mode === 'replace' ? merged : mergeCards(merged, currentItems))
}

function importReview(
  storage: TextStorage,
  { cards, cardReviews, reviewAnswers, reviewPreferences }: ReadBackup,
  mode: ImportMode,
) {
  const withCards = cards === undefined || importCards(storage, cards, mode)
  const withReviews = cardReviews === undefined || addReviews(storage, cardReviews)
  const withAnswers = reviewAnswers === undefined || addAnswers(storage, reviewAnswers, Date.now())
  const saved = withCards && withReviews && withAnswers
  if (reviewPreferences === undefined) return saved
  return savePreferences(storage, mergePreferences(loadPreferences(storage), reviewPreferences)) && saved
}

export function useBackup(storage: TextStorage) {
  const { tasks, importTasks } = useTasks()
  const { goals, importGoals } = useGoals()

  const exportText = (now: Date) =>
    createBackup({
      tasks,
      focusSessions: loadFocuses(storage),
      goals,
      cards: loadCards(storage),
      cardReviews: loadReviews(storage),
      reviewAnswers: loadAnswers(storage),
      reviewPreferences: loadPreferences(storage),
      nowIso: now.toISOString(),
    })

  function keepCurrent(copy: ReadBackup) {
    return saveBackup(storage, tasks) && (copy.goals === undefined || saveGoalsBackup(storage, goals))
  }

  function importBackup(copy: ReadBackup, mode: ImportMode): ImportResult {
    if (mode === 'replace' && !keepCurrent(copy)) return 'nothing-changed'
    addFocuses(storage, copy.focusSessions)
    importTasks(copy.tasks, mode)
    if (copy.goals !== undefined) importGoals(copy.goals, mode)
    const withReview = importReview(storage, copy, mode)
    announceImport()
    return withReview ? 'imported' : 'without-reviews'
  }

  return { exportText, importBackup }
}
