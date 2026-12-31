import { backupOf } from '../../helpers/backupOf'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_PREFERENCES } from '@/cards/model'
import { createFocus } from '@/focuses/focuses'
import { testGoal } from '../../helpers/testGoal'
import { renderApp } from '../../helpers/renderApp'
import { readSaved } from '../../helpers/readSaved'
import type { Task } from '@/tasks/model'
import type { Goal } from '@/goals/model'

const NOW = '2026-12-23T12:00:00.000Z'
const titles = () => readSaved('tasks').map((t) => t.title)
const focus = createFocus({ minutes: 10, taskId: 'b', title: 'Nova', instant: Date.parse(NOW) })
const buttonOf = (name: string) => screen.getByRole('button', { name })
const fromFile = [
  { id: 'a', title: 'Do arquivo' },
  { id: 'b', title: 'Nova' },
]
const file = (text = backupOf({ tasks: fromFile, focusSessions: [focus], nowIso: NOW })) =>
  new File([text], 'tarefas.json', { type: 'application/json' })

async function choose(file: File) {
  renderApp('/')
  fireEvent.click(buttonOf('Settings'))
  await userEvent.upload(screen.getByLabelText('Import'), file)
}

describe('Seus dados', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'Minha' }]))
  })
  afterEach(() => vi.restoreAllMocks())

  it('Exportar baixa um arquivo com as tarefas e os focos', async () => {
    localStorage.setItem('focusSessions', JSON.stringify([focus]))
    let blob
    URL.createObjectURL = vi.fn((b) => ((blob = b), 'blob:x'))
    URL.revokeObjectURL = vi.fn()
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    renderApp('/')
    fireEvent.click(buttonOf('Settings'))
    fireEvent.click(buttonOf('Export'))
    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect((clickSpy.mock.contexts[0] as HTMLAnchorElement).download).toMatch(/^tasks-\d{4}-\d\d-\d\d\.json$/)
    const content = JSON.parse(await blob!.text())
    expect(content.tasks.map((t: Task) => t.title)).toEqual(['Minha'])
    expect(content.focusSessions).toEqual([focus])
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:x')
  })

  it('mostra a prévia antes de gravar, e Juntar mantém a tarefa que já existe', async () => {
    await choose(file())
    expect(await screen.findByText('This backup has 2 tasks, 1 new to you.')).toBeInTheDocument()
    expect(titles()).toEqual(['Minha'])
    await userEvent.click(buttonOf('Merge'))
    expect(titles()).toEqual(['Minha', 'Nova'])
    expect(readSaved('focusSessions')).toEqual([focus])
    expect(screen.getByText('Backup imported.')).toBeInTheDocument()
  })

  it('Substituir só grava depois da confirmação e guarda a lista anterior', async () => {
    await choose(file())
    await userEvent.click(await screen.findByRole('button', { name: 'Replace' }))
    expect(titles()).toEqual(['Minha'])
    await userEvent.click(buttonOf('Yes, replace all'))
    expect(titles()).toEqual(['Do arquivo', 'Nova'])
    expect(readSaved('tasks_backup').map((t) => t.title)).toEqual(['Minha'])
  })

  it('se não der para guardar a lista anterior, não substitui', async () => {
    await choose(file())
    await userEvent.click(await screen.findByRole('button', { name: 'Replace' }))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === 'tasks_backup') throw new Error('QuotaExceeded')
      return original.call(this, key, value)
    })
    await userEvent.click(buttonOf('Yes, replace all'))
    expect(titles()).toEqual(['Minha'])
    expect(screen.getByText('Not enough space on this device. Nothing was changed.')).toBeInTheDocument()
  })

  it('Cancelar não muda nada', async () => {
    await choose(file())
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }))
    expect(titles()).toEqual(['Minha'])
    expect(screen.queryByRole('button', { name: 'Merge' })).toBeNull()
  })

  it('arquivo inválido mostra o motivo e não oferece importar', async () => {
    await choose(file('{"outro":1}'))
    expect(await screen.findByText('This file is not a Task Manager backup.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Merge' })).toBeNull()
    expect(titles()).toEqual(['Minha'])
  })

  it('arquivo acima de 5 MB é recusado sem ser lido', async () => {
    const big = file()
    Object.defineProperty(big, 'size', { value: 5 * 1024 * 1024 + 1 })
    big.text = vi.fn()
    await choose(big)
    expect(await screen.findByText('The file is larger than 5 MB.')).toBeInTheDocument()
    expect(big.text).not.toHaveBeenCalled()
  })

  describe('cartões da pessoa', () => {
    const cardId = (id: string, question: string) => ({ id, topic: 'git', question, answer: 'R' })
    const withCards = file(
      backupOf({
        tasks: fromFile,
        focusSessions: [],
        cards: [cardId('x', 'Da cópia'), cardId('y', 'Nova')],
        nowIso: NOW,
      }),
    )
    const questions = () => readSaved('cards').map(({ question }) => question)
    beforeEach(() =>
      localStorage.setItem('cards', JSON.stringify([cardId('w', 'Só aqui'), cardId('x', 'Do aparelho')])),
    )

    it('Merge mantém os do aparelho e acrescenta os novos', async () => {
      await choose(withCards)
      expect(await screen.findByText(/It also has 2 of your own cards\./)).toBeInTheDocument()
      fireEvent.click(buttonOf('Merge'))
      expect(questions()).toEqual(['Só aqui', 'Do aparelho', 'Nova'])
    })

    it('Replace usa o texto da cópia, sem apagar nenhum', async () => {
      await choose(withCards)
      fireEvent.click(await screen.findByRole('button', { name: 'Replace' }))
      fireEvent.click(buttonOf('Yes, replace all'))
      expect(questions()).toEqual(['Só aqui', 'Da cópia', 'Nova'])
    })
  })

  describe('goals', () => {
    const goal = (id: string, name: string) => testGoal({ id, name, pace: null })
    const names = () => readSaved('goals').map(({ name }) => name)
    const withGoals = (goals: Partial<Goal>[]) =>
      file(backupOf({ tasks: fromFile, focusSessions: [], goals, nowIso: NOW }))
    beforeEach(() => localStorage.setItem('goals', JSON.stringify([goal('m', 'Mine')])))

    it('Merge mantém a que já existe e acrescenta as novas', async () => {
      await choose(withGoals([goal('m', 'From file'), goal('n', 'New')]))
      expect(await screen.findByText(/It also has 2 goals\./)).toBeInTheDocument()
      await userEvent.click(buttonOf('Merge'))
      expect(names()).toEqual(['Mine', 'New'])
    })

    it('Replace troca as metas e guarda as anteriores', async () => {
      await choose(withGoals([goal('n', 'New')]))
      await userEvent.click(await screen.findByRole('button', { name: 'Replace' }))
      await userEvent.click(buttonOf('Yes, replace all'))
      expect(names()).toEqual(['New'])
      expect(readSaved('goals_backup').map(({ name }) => name)).toEqual(['Mine'])
    })

    it.each(['Merge', 'Replace'])('a trilha da meta e o conceito da etapa voltam iguais, em %s', async (mode) => {
      const steps = [{ id: 'e', title: 'Memória', doneDate: null, conceptId: 'so-memoria' }]
      const fromPath = { ...goal('n', 'Path'), pathId: 'concorrencia', modules: [{ id: 'z', name: '', steps }] }
      await choose(withGoals([fromPath]))
      await userEvent.click(await screen.findByRole('button', { name: mode }))
      if (mode === 'Replace') await userEvent.click(buttonOf('Yes, replace all'))
      expect(readSaved('goals').at(-1)).toMatchObject(fromPath)
    })

    it.each(['Merge', 'Replace'])('uma cópia antiga mantém as metas, em %s', async (mode) => {
      await choose(file())
      await userEvent.click(await screen.findByRole('button', { name: mode }))
      if (mode === 'Replace') await userEvent.click(buttonOf('Yes, replace all'))
      expect(names()).toEqual(['Mine'])
    })
  })

  describe('preferências da revisão', () => {
    const chosen = (extra: object) => ({ ...DEFAULT_PREFERENCES, ...extra })
    const mine = chosen({ level: 'advanced', count: 30, hidden: ['git'], levels: { a: 'advanced' } })
    const theirs = chosen({ format: 'true-false', hidden: ['docker'], levels: { a: 'beginner', b: 'beginner' } })
    const withPreferences = () =>
      file(backupOf({ tasks: fromFile, focusSessions: [], reviewPreferences: theirs, nowIso: NOW }))

    it('Merge mantém as do aparelho e soma os assuntos escondidos e os níveis', async () => {
      localStorage.setItem('reviewPreferences', JSON.stringify(mine))
      await choose(withPreferences())
      await userEvent.click(await screen.findByRole('button', { name: 'Merge' }))
      expect(readSaved('reviewPreferences')).toEqual({
        ...mine,
        hidden: ['git', 'docker'],
        levels: { a: 'advanced', b: 'beginner' },
      })
    })

    it('Merge em um aparelho sem nenhuma usa as do arquivo', async () => {
      await choose(withPreferences())
      await userEvent.click(await screen.findByRole('button', { name: 'Merge' }))
      expect(readSaved('reviewPreferences')).toEqual(theirs)
    })

    it('Replace usa as do arquivo', async () => {
      localStorage.setItem('reviewPreferences', JSON.stringify(mine))
      await choose(withPreferences())
      await userEvent.click(await screen.findByRole('button', { name: 'Replace' }))
      await userEvent.click(buttonOf('Yes, replace all'))
      expect(readSaved('reviewPreferences')).toEqual(theirs)
    })
  })

  describe('revisão de cartões', () => {
    const record = (lastDate: string, stage: number) => ({
      stage,
      dueDate: '2027-01-10',
      lastDate,
      reviews: 1,
      misses: 0,
    })
    const withReviews = (extra?: object) =>
      file(backupOf({ tasks: fromFile, focusSessions: [], nowIso: NOW, ...extra }))

    it('Exportar leva o progresso, sem o texto dos cartões', async () => {
      const answer = { cardId: 'd01', at: NOW, correct: true, format: 'flashcards', days: null, ms: 4000 }
      localStorage.setItem('cardReviews', JSON.stringify({ d01: record('2026-12-23', 1) }))
      localStorage.setItem('reviewAnswers', JSON.stringify([answer]))
      let blob
      URL.createObjectURL = vi.fn((b) => ((blob = b), 'blob:x'))
      URL.revokeObjectURL = vi.fn()
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
      renderApp('/')
      fireEvent.click(buttonOf('Settings'))
      fireEvent.click(buttonOf('Export'))
      const content = JSON.parse(await blob!.text())
      expect(content.cardReviews).toEqual({ d01: record('2026-12-23', 1) })
      expect(content.reviewAnswers).toEqual([answer])
      expect(JSON.stringify(content)).not.toContain('options')
    })

    it.each(['merge', 'replace'])('ao %s, fica a revisão mais recente de cada cartão', async (mode) => {
      localStorage.setItem('cardReviews', JSON.stringify({ a: record('2026-12-20', 1), b: record('2026-12-28', 1) }))
      await choose(withReviews({ cardReviews: { a: record('2026-12-25', 3), b: record('2026-12-01', 3) } }))
      expect(await screen.findByText(/It also has 2 reviewed cards\./)).toBeInTheDocument()
      if (mode === 'merge') await userEvent.click(buttonOf('Merge'))
      else {
        await userEvent.click(buttonOf('Replace'))
        await userEvent.click(buttonOf('Yes, replace all'))
      }
      expect(readSaved('cardReviews')).toMatchObject({ a: { stage: 3 }, b: { stage: 1 } })
    })

    it.each(['merge', 'replace'])('ao %s, o histórico de respostas se soma, sem repetir', async (mode) => {
      const now = new Date().toISOString()
      const answer = (cardId: string) => ({
        cardId,
        at: now,
        correct: true,
        format: 'flashcards',
        days: null,
        ms: 4000,
      })
      localStorage.setItem('reviewAnswers', JSON.stringify([answer('a'), answer('b')]))
      await choose(withReviews({ reviewAnswers: [answer('b'), answer('c')] }))
      await userEvent.click(await screen.findByRole('button', { name: mode === 'merge' ? 'Merge' : 'Replace' }))
      if (mode === 'replace') await userEvent.click(buttonOf('Yes, replace all'))
      expect(readSaved('reviewAnswers')).toEqual([answer('a'), answer('b'), answer('c')])
    })

    it('uma cópia antiga não apaga o progresso', async () => {
      localStorage.setItem('reviewAnswers', '[]')
      localStorage.setItem('cardReviews', JSON.stringify({ a: record('2026-12-20', 1) }))
      await choose(file())
      await userEvent.click(await screen.findByRole('button', { name: 'Merge' }))
      expect(readSaved('cardReviews')).toEqual({ a: record('2026-12-20', 1) })
      expect(readSaved('reviewPreferences')).toBeNull()
      expect(readSaved('reviewAnswers')).toEqual([])
    })

    it('se o progresso não couber, avisa', async () => {
      await choose(withReviews({ cardReviews: { a: record('2026-12-25', 3) } }))
      vi.spyOn(console, 'error').mockImplementation(() => {})
      const original = Storage.prototype.setItem
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
        if (key === 'cardReviews') throw new Error('QuotaExceeded')
        return original.call(this, key, value)
      })
      await userEvent.click(await screen.findByRole('button', { name: 'Merge' }))
      expect(screen.getByText(/^There was no space for: card reviews\. The rest was imported\./)).toBeInTheDocument()
    })
  })

  describe('quando falta espaço', () => {
    const goal = (id: string) => testGoal({ id, name: id, pace: null })
    const card = (id: string, answer: string) => ({ id, topic: 'git', question: `${id}?`, answer })
    const review = (lastDate: string) => ({ stage: 1, dueDate: '2027-01-10', lastDate, reviews: 1, misses: 0 })
    const preferences = (level: string) => ({ ...DEFAULT_PREFERENCES, level })
    const mine = {
      goals: [goal('minha')],
      cards: [card('x', 'minha')],
      cardReviews: { x: review('2026-12-20') },
      reviewPreferences: preferences('advanced'),
    }
    const theirs = {
      goals: [goal('do-arquivo')],
      cards: [card('x', 'do arquivo')],
      cardReviews: { x: review('2026-12-25') },
      reviewPreferences: preferences('beginner'),
    }
    const dated = fromFile.map((task) => ({ ...task, createdAt: NOW }))
    const complete = () => file(backupOf({ tasks: dated, focusSessions: [], ...theirs, nowIso: NOW }))
    const PARTS = ['goals', 'cards', 'cardReviews', 'reviewPreferences'] as const

    function noSpaceFor(failing: string) {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      const original = Storage.prototype.setItem
      return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
        if (key === failing) throw new Error('QuotaExceeded')
        return original.call(this, key, value)
      })
    }
    async function press(mode: string) {
      await userEvent.click(await screen.findByRole('button', { name: mode }))
      if (mode === 'Replace') await userEvent.click(buttonOf('Yes, replace all'))
    }
    beforeEach(() => {
      for (const [key, value] of Object.entries(mine)) localStorage.setItem(key, JSON.stringify(value))
    })

    it.each(['tasks', 'goals_backup'])('em um Replace sem espaço para %s, as cópias guardadas voltam', async (key) => {
      localStorage.setItem('tasks_backup', '{quebrado')
      await choose(complete())
      const before = { ...localStorage }
      noSpaceFor(key)
      await press('Replace')
      expect(screen.getByText('Not enough space on this device. Nothing was changed.')).toBeInTheDocument()
      expect({ ...localStorage }).toEqual(before)
    })

    it.each(PARTS.flatMap((part) => ['Merge', 'Replace'].map((mode) => [part, mode] as const)))(
      'sem espaço para %s em um %s, o que já existia nela continua',
      async (part, mode) => {
        await choose(complete())
        noSpaceFor(part)
        await press(mode)
        expect(screen.getByText(new RegExp(`with ${mode}\\.$`))).toBeInTheDocument()
        expect(JSON.parse(localStorage.getItem(part)!)).toMatchObject(mine[part])
      },
    )

    it.each(PARTS)(
      'sem espaço para %s, repetir o Replace completa e mantém a lista de antes guardada',
      async (part) => {
        await choose(complete())
        const spy = noSpaceFor(part)
        await press('Replace')
        spy.mockRestore()
        await userEvent.upload(screen.getByLabelText('Import'), complete())
        await press('Replace')
        expect(screen.getByText('Backup imported.')).toBeInTheDocument()
        expect(titles()).toEqual(['Do arquivo', 'Nova'])
        expect(readSaved('goals').map(({ name }) => name)).toEqual(['do-arquivo'])
        expect(readSaved('cards')).toMatchObject(theirs.cards)
        expect(readSaved('cardReviews')).toEqual(theirs.cardReviews)
        expect(readSaved('reviewPreferences')).toEqual(theirs.reviewPreferences)
        expect(readSaved('tasks_backup').map((t) => t.title)).toEqual(['Minha'])
        expect(readSaved('goals_backup').map(({ name }) => name)).toEqual(['minha'])
      },
    )
  })

  it('um Replace guarda também a etapa de uma meta que não está no arquivo', async () => {
    const step = { id: 'step-e', title: 'Etapa', stepId: 'e', description: 'Anotada', createdAt: NOW }
    const dated = fromFile.map((task) => ({ ...task, createdAt: NOW }))
    localStorage.setItem('tasks', JSON.stringify([...dated, step]))
    await choose(file(backupOf({ tasks: dated, focusSessions: [], nowIso: NOW })))
    await userEvent.click(await screen.findByRole('button', { name: 'Replace' }))
    await userEvent.click(buttonOf('Yes, replace all'))
    expect(titles()).toEqual(['Do arquivo', 'Nova'])
    expect(readSaved('tasks_backup').map((t) => t.title)).toEqual(['Do arquivo', 'Nova', 'Etapa'])
  })

  it('um Replace em uma lista vazia não apaga a lista corrompida que está guardada', async () => {
    localStorage.setItem('tasks', '{quebrado')
    localStorage.setItem('goals', '{quebrada')
    await choose(file(backupOf({ tasks: fromFile, focusSessions: [], goals: [], nowIso: NOW })))
    await userEvent.click(await screen.findByRole('button', { name: 'Replace' }))
    await userEvent.click(buttonOf('Yes, replace all'))
    expect(titles()).toEqual(['Do arquivo', 'Nova'])
    expect(localStorage.getItem('tasks_backup')).toBe('{quebrado')
    expect(localStorage.getItem('goals_backup')).toBe('{quebrada')
  })

  it('com a Revisão aberta, um toque depois do Replace mantém as preferências do arquivo', async () => {
    const theirs = { ...DEFAULT_PREFERENCES, format: 'true-false', hidden: ['nextjs'], levels: { git: 'advanced' } }
    localStorage.setItem('reviewPreferences', JSON.stringify({ ...DEFAULT_PREFERENCES, level: 'advanced' }))
    renderApp('/review')
    fireEvent.click(buttonOf('Settings'))
    const text = backupOf({ tasks: fromFile, focusSessions: [], reviewPreferences: theirs, nowIso: NOW })
    await userEvent.upload(screen.getByLabelText('Import'), file(text))
    await userEvent.click(await screen.findByRole('button', { name: 'Replace' }))
    await userEvent.click(buttonOf('Yes, replace all'))
    fireEvent.click(await screen.findByRole('link', { name: /^Docker/ }))
    fireEvent.click(await screen.findByRole('radio', { name: '20 cards' }))
    expect(readSaved('reviewPreferences')).toEqual({ ...theirs, count: 20 })
  })
})
