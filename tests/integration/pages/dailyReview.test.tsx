import { backupOf } from '../../helpers/backupOf'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { fakeAlerts } from '../../helpers/fakeAlerts'
import { renderApp } from '../../helpers/renderApp'
import { readSaved } from '../../helpers/readSaved'

const TODAY = '2026-12-29'
const record = (dueDate = TODAY) => ({ stage: 1, dueDate, lastDate: '2026-12-26', reviews: 1, misses: 0 })
const ownCard = (id: string, extra?: object) => ({
  id,
  topic: 'Culinaria',
  theme: 'Massas',
  question: `Pergunta ${id}`,
  answer: `Resposta ${id}`,
  ...extra,
})
const save = (data: object) =>
  Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value)))
const buttonOf = (name: string) => screen.getByRole('button', { name })
const row = (name: string) => screen.findByRole('link', { name })
const settle = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms))
const open = (path = '/') => renderApp(path, { alerts: fakeAlerts() })

async function importBackup(data: object) {
  const copy = backupOf({ tasks: [], focusSessions: [], ...data, nowIso: new Date().toISOString() })
  fireEvent.click(buttonOf('Settings'))
  fireEvent.change(screen.getByLabelText('Import'), { target: { files: [new File([copy], 'copia.json')] } })
  fireEvent.click(await screen.findByRole('button', { name: 'Merge' }))
  expect(await screen.findByText('Backup imported.')).toBeInTheDocument()
}

async function remember(reviews: number) {
  for (let i = 0; i < reviews; i += 1) {
    fireEvent.click(await screen.findByRole('button', { name: 'Show answer' }))
    fireEvent.click(buttonOf('I knew it'))
  }
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date(2026, 11, 29, 9, 0))
  localStorage.clear()
})
afterEach(() => vi.useRealTimers())

describe('linha da revisão em Today', () => {
  it('com 3 vencidos mostra "Review 3 cards", abre a sessão com eles e some ao terminar', async () => {
    save({
      tasks: [{ id: 'a', title: 'Ler', todaySince: TODAY }],
      cards: ['a', 'b', 'c', 'd'].map((id) => ownCard(id)),
      cardReviews: { a: record(), b: record(), c: record('2026-12-01'), d: record('2026-12-30') },
    })
    const { router } = open()
    const today = screen.getByRole('region', { name: 'Today' })
    fireEvent.click(await within(today).findByRole('link', { name: 'Review 3 cards' }))
    expect(router.state.location.pathname).toBe('/review/today')
    expect(await screen.findByText('0 of 3 done')).toBeInTheDocument()
    await remember(3)
    expect(screen.getByText('3 of 3 right the first time')).toBeInTheDocument()
    fireEvent.click(buttonOf('Back to tasks'))
    await settle(50)
    expect(screen.queryByRole('link', { name: /^Review \d/ })).toBeNull()
  })

  it('fica fora da contagem de tarefas, e um cartão só vem no singular', async () => {
    save({
      tasks: [{ id: 'a', title: 'Ler', todaySince: TODAY }],
      cards: [ownCard('a')],
      cardReviews: { a: record() },
    })
    open()
    expect(await row('Review 1 card')).toBeInTheDocument()
    expect(screen.getByText('0 of 1 done')).toBeInTheDocument()
  })

  it.each([
    ['sem nenhuma tarefa', []],
    [
      'só com tarefas de outros dias concluídas',
      [{ id: 'a', title: 'Ler', completed: true, completedAt: '2026-12-20T12:00:00.000Z' }],
    ],
  ])('aparece em Today %s', async (_case, tasks) => {
    save({ tasks, cards: [ownCard('a')], cardReviews: { a: record() } })
    open()
    await row('Review 1 card')
    expect(
      within(screen.getByRole('region', { name: 'Today' })).getByRole('link', { name: 'Review 1 card' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Drag a task here/)).toBeNull()
  })

  it('não conta assunto escondido nem cartão que não existe mais', async () => {
    save({
      cards: [ownCard('a'), ownCard('b', { topic: 'Outro' })],
      cardReviews: { a: record(), b: record(), sumiu: record() },
      reviewPreferences: { hidden: ['Outro'] },
    })
    open()
    expect(await row('Review 1 card')).toBeInTheDocument()
  })

  it('uma revisão feita em outra aba atualiza a linha', async () => {
    save({ cards: [ownCard('a'), ownCard('b')], cardReviews: { a: record(), b: record() } })
    open()
    await row('Review 2 cards')
    const newValue = JSON.stringify({ a: record(), b: record('2027-01-05') })
    act(() =>
      window.dispatchEvent(new StorageEvent('storage', { key: 'cardReviews', newValue, storageArea: localStorage })),
    )
    expect(await row('Review 1 card')).toBeInTheDocument()
  })

  it('aparece logo depois de importar uma cópia, mesmo sem nenhuma tarefa nova', async () => {
    open()
    await importBackup({ cards: [ownCard('a'), ownCard('b')], cardReviews: { a: record(), b: record() } })
    expect(await row('Review 2 cards')).toBeInTheDocument()
  })

  it('aparece logo depois de trazer os dados pelo app vazio', async () => {
    open()
    const copy = backupOf({
      tasks: [],
      focusSessions: [],
      cards: [ownCard('a')],
      cardReviews: { a: record() },
      nowIso: new Date().toISOString(),
    })
    fireEvent.change(screen.getByLabelText('Choose file'), { target: { files: [new File([copy], 'copia.json')] } })
    fireEvent.click(await screen.findByRole('button', { name: 'Import' }))
    expect(await row('Review 1 card')).toBeInTheDocument()
  })

  it('ao importar, soma os cartões novos da cópia e tira os do assunto que ela esconde', async () => {
    save({ cards: [ownCard('a'), ownCard('b', { topic: 'Outro' })], cardReviews: { a: record(), b: record() } })
    open()
    await row('Review 2 cards')
    await importBackup({
      cards: [ownCard('c'), ownCard('d')],
      cardReviews: { c: record(), d: record() },
      reviewPreferences: { hidden: ['Outro'], levels: {} },
    })
    expect(await row('Review 3 cards')).toBeInTheDocument()
  })
})

describe('sessão do dia', () => {
  it('respeita a quantidade escolhida, e "New session" segue com os que faltam', async () => {
    const ids = Array.from({ length: 12 }, (_, i) => `c${i}`)
    save({ cards: ids.map((id) => ownCard(id)), cardReviews: Object.fromEntries(ids.map((id) => [id, record()])) })
    const { router } = open('/review/today')
    expect(await screen.findByText('0 of 10 done')).toBeInTheDocument()
    await remember(10)
    fireEvent.click(buttonOf('New session'))
    expect(await screen.findByText('0 of 2 done')).toBeInTheDocument()
    await remember(2)
    fireEvent.click(buttonOf('New session'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/review'))
  })

  it('com só perguntas abertas, usa Flashcards mesmo com outro formato escolhido', async () => {
    save({
      cards: [ownCard('a')],
      cardReviews: { a: record() },
      reviewPreferences: { format: 'multiple-choice', level: 'advanced' },
    })
    open('/review/today')
    await remember(1)
    expect(readSaved('cardReviews').a).toMatchObject({ stage: 2, lastDate: TODAY })
  })

  it('um cartão importado sem frases de True or false é revisado como flashcard', async () => {
    const options = [
      { text: 'Sim', correct: true },
      { text: 'Não', correct: false },
    ]
    save({
      cards: [{ ...ownCard('a'), options }],
      cardReviews: { a: record() },
      reviewPreferences: { format: 'true-false' },
    })
    open('/review/today')
    await remember(1)
    expect(readSaved('cardReviews').a).toMatchObject({ stage: 2, lastDate: TODAY })
  })

  it('sem vencidos, vai para o catálogo, e "End session" volta para as tarefas', async () => {
    save({ cards: [ownCard('a')], cardReviews: { a: record('2027-01-05') } })
    const empty = open('/review/today')
    await waitFor(() => expect(empty.router.state.location.pathname).toBe('/review'))
    empty.unmount()
    save({ cardReviews: { a: record() } })
    const { router } = open('/review/today')
    fireEvent.click(await screen.findByRole('button', { name: 'End session' }))
    expect(router.state.location.pathname).toBe('/')
  })
})

describe('foco na revisão', () => {
  const focus = () => within(screen.getByRole('region', { name: 'Focus timer' }))

  it('soma os minutos no resumo da semana como "Review"', async () => {
    const { router } = open('/review/redes')
    await screen.findByRole('button', { name: 'Start' })
    fireEvent.click(focus().getByRole('button', { name: 'Focus for 25 min' }))
    await settle(60_000)
    expect(focus().getByRole('timer')).toHaveTextContent('24:00')
    await settle(24 * 60_000 + 500)
    expect(focus().getByText('Ready for a short break')).toBeInTheDocument()
    expect(readSaved('focusSessions')).toMatchObject([{ taskId: 'review', title: 'Review', minutes: 25 }])
    await act(() => router.navigate('/summary'))
    expect(screen.getByRole('list', { name: 'What you did' })).toHaveTextContent('ReviewDid 125 min')
  })

  it('continua no painel da tela de tarefas, sem tarefa para concluir, e "End focus" encerra', async () => {
    const { router } = open('/review/redes')
    await screen.findByRole('button', { name: 'Start' })
    fireEvent.click(focus().getByRole('button', { name: 'Focus for 25 min' }))
    await act(() => router.navigate('/'))
    const panel = within(screen.getByRole('complementary', { name: 'In progress' }))
    expect(panel.getByRole('link', { name: 'Review' })).toHaveAttribute('href', '/review')
    expect(panel.queryByRole('button', { name: 'Complete task' })).toBeNull()
    fireEvent.click(panel.getByRole('button', { name: 'Pause' }))
    fireEvent.click(panel.getByRole('button', { name: 'End focus' }))
    expect(screen.queryByRole('complementary', { name: 'In progress' })).toBeNull()
    expect(readSaved('focusSessions')).toBeNull()
  })
})
