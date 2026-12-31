import { useState } from 'react'
import { MAX_BYTES, createBackup, readBackup } from './backup'
import { announceImport } from './importEvent'
import { mergeCards, mergePreferences } from '../cards/model'
import {
  addAnswers,
  addReviews,
  hasPreferences,
  loadAnswers,
  loadCards,
  loadPreferences,
  loadReviews,
  saveCards,
  savePreferences,
} from '../cards/storage'
import { addFocuses, loadFocuses } from '../focuses/storage'
import { useGoals } from '../goals/goalsContext'
import { goalsReducer } from '../goals/goalsReducer'
import { saveGoals, saveGoalsBackup } from '../goals/storage'
import { useLanguage } from '../language/languageContext'
import { FileError } from '../lib/fileError'
import { saveBackup, saveTasks } from '../tasks/storage'
import { useTasks } from '../tasks/TasksContext'
import { tasksReducer } from '../tasks/tasksReducer'
import type { ChangeEvent } from 'react'
import type { AppData, ReadBackup } from './backup'
import type { Card } from '../cards/model'
import type { TextStorage } from '../lib/textStorage'
import type { ImportMode } from '../tasks/tasksReducer'

type Part = Exclude<keyof AppData, 'tasks'>

// Sem as tarefas, nada entra. A lista traz as outras partes que não couberam
export type ImportResult = 'imported' | 'nothing-changed' | Part[]

// Nenhum cartão é apagado. Para o mesmo id, Merge mantém o texto do aparelho e Replace usa o da cópia
function importCards(storage: TextStorage, cards: Card[], mode: ImportMode) {
  const currentItems = loadCards(storage)
  const merged = mergeCards(currentItems, cards)
  return saveCards(storage, mode === 'replace' ? merged : mergeCards(merged, currentItems))
}

export function useBackup(storage: TextStorage) {
  const { tasks, importTasks } = useTasks()
  const { goals, importGoals } = useGoals()

  const isEmpty = () =>
    tasks.length === 0 &&
    goals.length === 0 &&
    loadFocuses(storage).length === 0 &&
    loadCards(storage).length === 0 &&
    Object.keys(loadReviews(storage)).length === 0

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

  // Grava antes de mostrar, para saber o que coube. As tarefas vão primeiro, porque sem elas nada mais entra
  function importBackup(copy: ReadBackup, mode: ImportMode): ImportResult {
    const keepsPreferences = mode === 'merge' && !isEmpty() && hasPreferences(storage)
    if (mode === 'replace' && !keepCurrent(copy)) return 'nothing-changed'
    if (!saveTasks(storage, tasksReducer(tasks, { type: 'import', tasks: copy.tasks, mode }))) return 'nothing-changed'
    importTasks(copy.tasks, mode)

    const leftOut: Part[] = []
    function add<P extends Part>(part: P, save: (value: NonNullable<ReadBackup[P]>) => boolean) {
      const value = copy[part]
      if (value !== undefined && !save(value as NonNullable<ReadBackup[P]>)) leftOut.push(part)
    }
    add('goals', (imported) => {
      const saved = saveGoals(storage, goalsReducer(goals, { type: 'import', goals: imported, mode }))
      if (saved) importGoals(imported, mode)
      return saved
    })
    add('cards', (cards) => importCards(storage, cards, mode))
    add('cardReviews', (cardReviews) => addReviews(storage, cardReviews))
    add('focusSessions', (focusSessions) => addFocuses(storage, focusSessions))
    add('reviewAnswers', (reviewAnswers) => addAnswers(storage, reviewAnswers, Date.now()))
    add('reviewPreferences', (preferences) =>
      savePreferences(
        storage,
        keepsPreferences ? mergePreferences(loadPreferences(storage), preferences) : preferences,
      ),
    )
    announceImport()
    return leftOut.length === 0 ? 'imported' : leftOut
  }

  return { exportText, importBackup, isEmpty }
}

// A escolha do arquivo e o que ela responde, iguais no menu e no app vazio
export function useChosenBackup() {
  const { settings, common } = useLanguage().t
  const [copy, setCopy] = useState<ReadBackup | null>(null)
  // O código do resultado ou do erro. A frase sai no idioma da tela
  const [message, setMessage] = useState<ImportResult | string | null>(null)

  function clear(next: ImportResult | string | null = null) {
    setCopy(null)
    setMessage(next)
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    clear()
    if (file.size > MAX_BYTES) {
      setMessage('too-large')
    } else {
      try {
        setCopy(readBackup(await file.text(), new Date().toISOString()))
      } catch (error) {
        // O navegador também falha ao ler, como em um arquivo apagado depois da escolha
        if (!(error instanceof FileError)) console.error('Could not read the backup file.', error)
        setMessage(error instanceof FileError ? error.code : 'not-a-backup')
      }
    }
    input.value = ''
  }

  function sentence() {
    if (message === null) return null
    if (typeof message !== 'string') return settings.leftOut(message.map((part) => settings.parts[part]))
    const sentences: Record<string, string> = {
      ...settings.importResults,
      ...settings.backupErrors,
      downloaded: settings.downloaded,
      'too-large': common.fileTooLarge,
    }
    return sentences[message]
  }

  return { copy, message: sentence(), choose, clear }
}
