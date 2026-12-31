import { normalizeAnswers } from '../cards/answers'
import { normalizeCards, normalizePreferences } from '../cards/model'
import { normalizeReviews } from '../cards/schedule'
import { FileError } from '../lib/fileError'
import { normalizeFocuses } from '../focuses/focuses'
import { normalizeGoals } from '../goals/model'
import { normalizeTasks } from '../tasks/model'
import { convertLegacyBackup } from './legacy'
import type { Card, ReviewPreferences } from '../cards/model'
import type { AnswerRecord } from '../cards/answers'
import type { CardReviews } from '../cards/schedule'
import type { FocusSession } from '../focuses/focuses'
import type { Goal } from '../goals/model'
import type { Task } from '../tasks/model'

export type AppData = {
  tasks: Task[]
  focusSessions: FocusSession[]
  goals: Goal[]
  cards: Card[]
  cardReviews: CardReviews
  reviewAnswers: AnswerRecord[]
  reviewPreferences: ReviewPreferences
}

// Um arquivo antigo pode não ter os campos mais novos
export type ReadBackup = Pick<AppData, 'tasks' | 'focusSessions'> & {
  [field in Exclude<keyof AppData, 'tasks' | 'focusSessions'>]: AppData[field] | undefined
}

const APP = 'trilhei'
const VERSION = 2

export const MAX_BYTES = 5 * 1024 * 1024

const notABackup = () => new FileError('not-a-backup', 'This file is not a Task Manager backup.')

const twoDigits = (n: number) => String(n).padStart(2, '0')

export function fileName(data: Date) {
  return `tasks-${data.getFullYear()}-${twoDigits(data.getMonth() + 1)}-${twoDigits(data.getDate())}.json`
}

export function createBackup({
  tasks,
  focusSessions,
  goals,
  cards,
  cardReviews,
  reviewAnswers,
  reviewPreferences,
  nowIso,
}: AppData & { nowIso: string }) {
  return JSON.stringify(
    {
      app: APP,
      version: VERSION,
      exportedAt: nowIso,
      tasks,
      focusSessions,
      goals,
      cards,
      cardReviews,
      reviewAnswers,
      reviewPreferences,
    },
    null,
    2,
  )
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function withoutDuplicates(tasks: Task[]) {
  const seen = new Set<string>()
  return tasks.filter(({ id }) => !seen.has(id) && seen.add(id))
}

export function readBackup(text: string, nowIso: string): ReadBackup {
  const raw = convertLegacyBackup(parseJson(text))
  if (!isObject(raw) || raw.app !== APP || !Number.isInteger(raw.version)) throw notABackup()
  if (Number(raw.version) > VERSION)
    throw new FileError('newer-version', 'This file is from a newer version of the app.')
  if (!Array.isArray(raw.tasks)) throw notABackup()
  return {
    tasks: withoutDuplicates(normalizeTasks(raw.tasks, nowIso)),
    focusSessions: normalizeFocuses(raw.focusSessions),
    // Uma cópia antiga pode não ter estes campos: undefined quer dizer "sem dado", e não "apagar"
    goals: raw.goals === undefined ? undefined : normalizeGoals(raw.goals),
    cards: raw.cards === undefined ? undefined : normalizeCards(raw.cards),
    cardReviews: raw.cardReviews === undefined ? undefined : normalizeReviews(raw.cardReviews),
    reviewAnswers: raw.reviewAnswers === undefined ? undefined : normalizeAnswers(raw.reviewAnswers),
    reviewPreferences: raw.reviewPreferences === undefined ? undefined : normalizePreferences(raw.reviewPreferences),
  }
}
