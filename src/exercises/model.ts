import { STAGES, status } from '../cards/schedule'
import { shuffle } from '../cards/session'
import type { Card } from '../cards/model'
import type { CardReview, CardReviews } from '../cards/schedule'
import type { Random } from '../cards/session'

export type Exercise = {
  id: string
  topic: string
  situation: string
  before: string
  after: string
  pieces: string[]
  wrongPieces: string[]
  accepted: string[]
  terminal: boolean
  ignoreCase: boolean
  explanation: string
  source: NonNullable<Card['source']>
}

// `card` é o nome que a fila da sessão espera para o que está sendo perguntado
export type ExerciseItem = { card: Exercise; practice: boolean; withPieces: boolean; options: string[] }

const ID_PREFIX = 'fill-'
const SESSION_LIMIT = 10
const DAYS_TO_TYPE = 7
const MAX_PIECES = 3
const WRONG_PIECES = 3

export const isExerciseId = (id: string) => id.startsWith(ID_PREFIX)

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
// O espaço em volta da parte que falta faz parte da linha
const lineText = (value: unknown) => (typeof value === 'string' ? value : '')
const texts = (value: unknown) => (Array.isArray(value) ? value.map(text).filter((item) => item !== '') : [])

export function normalizeExercise(raw: unknown): Exercise | null {
  if (!isObject(raw) || !isObject(raw.source)) return null
  const exercise: Exercise = {
    id: text(raw.id),
    topic: text(raw.topic),
    situation: text(raw.situation),
    before: lineText(raw.before),
    after: lineText(raw.after),
    pieces: texts(raw.pieces),
    wrongPieces: texts(raw.wrongPieces),
    accepted: texts(raw.accepted),
    terminal: raw.terminal === true,
    ignoreCase: raw.ignoreCase === true,
    explanation: text(raw.explanation),
    source: { title: text(raw.source.title), url: text(raw.source.url) },
  }
  const { id, topic, situation, pieces, wrongPieces, explanation, source } = exercise
  const allDifferent = new Set([...pieces, ...wrongPieces]).size === pieces.length + wrongPieces.length
  const complete =
    isExerciseId(id) &&
    [topic, situation, explanation, source.title].every((item) => item !== '') &&
    source.url.startsWith('https://') &&
    pieces.length > 0 &&
    pieces.length <= MAX_PIECES &&
    wrongPieces.length === WRONG_PIECES &&
    allDifferent
  return complete ? exercise : null
}

export const answerText = ({ pieces }: Pick<Exercise, 'pieces'>) => pieces.join(' ')

export const fullLine = ({ before, after, pieces }: Pick<Exercise, 'before' | 'after' | 'pieces'>) =>
  `${before}${answerText({ pieces })}${after}`

// O teclado do celular troca dois hifens por travessão e aspas retas por curvas
const asTyped = (value: string) =>
  value
    .replaceAll('\u2014', '--')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .trim()
    .replace(/\s+/g, ' ')

export function isRight(exercise: Exercise, given: string) {
  const comparable = (value: string) => (exercise.ignoreCase ? asTyped(value).toLowerCase() : asTyped(value))
  return [answerText(exercise), ...exercise.accepted].some((right) => comparable(right) === comparable(given))
}

// Dois acertos seguidos levam o intervalo a 7 dias, e um erro o traz de volta ao começo
export const usesPieces = (record: CardReview | undefined) => (STAGES[record?.stage ?? 0] ?? 0) < DAYS_TO_TYPE

type Choice = { exercises: Exercise[]; cardReviews: CardReviews; today: string; draw: Random }

export function buildExercises({ exercises, cardReviews, today, draw }: Choice): ExerciseItem[] {
  return (['due', 'new', 'practice'] as const)
    .flatMap((name) =>
      shuffle(
        exercises.filter(({ id }) => status(cardReviews[id], today) === name),
        draw,
      ),
    )
    .slice(0, SESSION_LIMIT)
    .map((card) => ({
      card,
      practice: status(cardReviews[card.id], today) === 'practice',
      withPieces: usesPieces(cardReviews[card.id]),
      options: shuffle([...card.pieces, ...card.wrongPieces], draw),
    }))
}
