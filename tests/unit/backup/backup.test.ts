import { backupOf } from '../../helpers/backupOf'
import { like } from '../../helpers/like'
import { describe, expect, it } from 'vitest'
import { readBackup, fileName, MAX_BYTES } from '@/backup/backup'
import { DEFAULT_PREFERENCES, normalizeCards } from '@/cards/storage'
import { createFocus } from '@/focuses/focuses'
import { normalizeGoals } from '@/goals/model'
import { createTask } from '@/tasks/model'
import { testGoal } from '../../helpers/testGoal'
import type { Task } from '@/tasks/model'
import type { FocusSession } from '@/focuses/focuses'

const NOW = '2026-12-23T12:00:00.000Z'
const tasks = [
  { ...createTask('Um', 'desc', NOW, 'a'), priority: 'high', pomodorosDone: 3 },
  createTask('Dois', '', NOW, 'b'),
] as Task[]
const focusSessions = [
  createFocus({ minutes: 10, taskId: 'a', title: 'Um', instant: Date.parse(NOW) }),
] as FocusSession[]
const copy = () => backupOf({ tasks, focusSessions, nowIso: NOW })

describe('cópia das tarefas', () => {
  it('criar e ler devolve as mesmas tarefas e focos', () => {
    expect(readBackup(copy(), NOW)).toEqual({ tasks, focusSessions })
  })

  it('o arquivo diz de qual app veio, a versão e quando', () => {
    expect(JSON.parse(copy())).toMatchObject({ app: 'trilhei', version: 2, exportedAt: NOW })
    expect(fileName(new Date(2026, 0, 5, 23, 59))).toBe('tasks-2026-01-05.json')
  })

  it.each([
    ['texto que não é JSON', 'oi', 'This file is not a Task Manager backup.'],
    ['JSON de outro app', '{"tasks":[]}', 'This file is not a Task Manager backup.'],
    ['null', 'null', 'This file is not a Task Manager backup.'],
    ['sem lista de tarefas', JSON.stringify({ app: 'trilhei', version: 2 }), 'This file is not a Task Manager backup.'],
    [
      'versão futura',
      JSON.stringify({ app: 'trilhei', version: 3, tasks: [] }),
      'This file is from a newer version of the app.',
    ],
  ])('recusa %s com uma mensagem clara', (_, text, message) => {
    expect(() => readBackup(text, NOW)).toThrow(message)
  })

  it('o limite é de 5 MB', () => {
    expect(MAX_BYTES).toBe(5 * 1024 * 1024)
  })

  it('normaliza cada tarefa, descarta o que não é tarefa e não repete ids', () => {
    const text = JSON.stringify({
      app: 'trilhei',
      version: 2,
      tasks: [{ id: 'x', title: 'X', priority: 'urgente' }, 5, { id: 'x', title: 'Cópia' }],
      focusSessions: 'nada',
    })
    const r = readBackup(text, NOW)
    expect(r.tasks).toEqual([createTask('X', '', NOW, 'x')])
    expect(r.focusSessions).toEqual([])
  })

  it('leva os cartões da pessoa, valida o que veio, e uma cópia antiga diz que não os tem', () => {
    const cards = normalizeCards([{ id: 'a', topic: 'git', question: 'P?', answer: 'R' }])
    expect(cards).toHaveLength(1)
    expect(readBackup(backupOf({ tasks, focusSessions, cards, nowIso: NOW }), NOW).cards).toEqual(cards)
    expect(readBackup(backupOf({ tasks, focusSessions, cards: like([5, {}]), nowIso: NOW }), NOW).cards).toEqual([])
    expect(readBackup(copy(), NOW).cards).toBeUndefined()
  })

  it('leva as metas, valida o que veio, e uma cópia antiga diz que não as tem', () => {
    const { modules } = testGoal()
    modules[0].steps[0].conceptId = 'so-memoria'
    const goals = normalizeGoals([testGoal({ pathId: 'concorrencia', modules })])
    expect([goals[0].pathId, goals[0].modules[0].steps[0].conceptId]).toEqual(['concorrencia', 'so-memoria'])
    expect(readBackup(backupOf({ tasks, focusSessions, goals, nowIso: NOW }), NOW).goals).toEqual(goals)
    expect(readBackup(backupOf({ tasks, focusSessions, goals: like([5]), nowIso: NOW }), NOW).goals).toEqual([])
    expect(readBackup(copy(), NOW).goals).toBeUndefined()
  })

  describe('revisão de cartões', () => {
    const cardReviews = { a: { stage: 1, dueDate: '2026-12-26', lastDate: '2026-12-23', reviews: 1, misses: 0 } }
    const reviewPreferences = { ...DEFAULT_PREFERENCES, hidden: ['git'], levels: { a: 'advanced' } }

    it('leva o progresso e as preferências, e lê de volta', () => {
      const text = backupOf({ tasks, focusSessions, cardReviews, reviewPreferences, nowIso: NOW })
      expect(readBackup(text, NOW)).toEqual({ tasks, focusSessions, cardReviews, reviewPreferences })
    })

    it('uma cópia antiga diz que não tem esses dados, em vez de trazê-los vazios', () => {
      const { cardReviews: r, reviewPreferences: p } = readBackup(copy(), NOW)
      expect([r, p]).toEqual([undefined, undefined])
    })

    it('leva o histórico de respostas, valida o que veio, e uma cópia antiga diz que não o tem', () => {
      const reviewAnswers = [{ cardId: 'a', at: NOW, correct: true, format: 'flashcards', days: null, ms: 4000 }]
      const roundTrip = (list: unknown[]) =>
        readBackup(backupOf({ tasks, focusSessions, reviewAnswers: list, nowIso: NOW }), NOW).reviewAnswers
      expect(roundTrip(reviewAnswers)).toEqual(reviewAnswers)
      expect(roundTrip([...reviewAnswers, { cardId: 'b' }])).toEqual(reviewAnswers)
      expect(readBackup(copy(), NOW).reviewAnswers).toBeUndefined()
    })

    it('um ano com 30 respostas por dia cabe no limite do arquivo', () => {
      const reviewAnswers = Array.from({ length: 365 * 30 }, (_, i) => ({
        cardId: 'redes-encapsulamento',
        at: new Date(Date.parse(NOW) - i * 1000).toISOString(),
        correct: false,
        format: 'true-false',
        days: 60,
        ms: 30000,
      }))
      expect(backupOf({ tasks, focusSessions, reviewAnswers, nowIso: NOW }).length).toBeLessThan(MAX_BYTES / 2)
    })

    it('valida o que veio do arquivo', () => {
      const text = backupOf({
        tasks,
        focusSessions,
        cardReviews: { ...cardReviews, b: 5 },
        reviewPreferences: 'nada',
        nowIso: NOW,
      })
      expect(readBackup(text, NOW)).toMatchObject({ cardReviews, reviewPreferences: DEFAULT_PREFERENCES })
    })
  })
})
