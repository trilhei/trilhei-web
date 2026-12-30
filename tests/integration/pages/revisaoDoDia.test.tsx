import { backupOf } from '../../helpers/backupOf'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { alertasFalsos } from '../../helpers/alertas'
import { renderApp } from '../../helpers/renderApp'
import { readSaved } from '../../helpers/readSaved'

const TODAY = '2026-12-29'
const record = (dueDate = TODAY) => ({ stage: 1, dueDate, lastDate: '2026-12-26', reviews: 1, misses: 0 })
const pessoal = (id: string, extra?: object) => ({
  id,
  topic: 'Culinaria',
  theme: 'Massas',
  question: `Pergunta ${id}`,
  answer: `Resposta ${id}`,
  ...extra,
})
const save = (data: object) =>
  Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value)))
const botao = (name: string) => screen.getByRole('button', { name })
const row = (name: string) => screen.findByRole('link', { name })
const esperar = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms))
const abrir = (path = '/') => renderApp(path, { alerts: alertasFalsos() })

async function importBackup(data: object) {
  const copy = backupOf({ tasks: [], focusSessions: [], ...data, nowIso: new Date().toISOString() })
  fireEvent.click(botao('Settings'))
  fireEvent.change(screen.getByLabelText('Import'), { target: { files: [new File([copy], 'copia.json')] } })
  fireEvent.click(await screen.findByRole('button', { name: 'Merge' }))
  expect(await screen.findByText('Backup imported.')).toBeInTheDocument()
}

async function lembrar(reviews: number) {
  for (let i = 0; i < reviews; i += 1) {
    fireEvent.click(await screen.findByRole('button', { name: 'Show answer' }))
    fireEvent.click(botao('I knew it'))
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
      cards: ['a', 'b', 'c', 'd'].map((id) => pessoal(id)),
      cardReviews: { a: record(), b: record(), c: record('2026-12-01'), d: record('2026-12-30') },
    })
    const { router } = abrir()
    const today = screen.getByRole('region', { name: 'Today' })
    fireEvent.click(await within(today).findByRole('link', { name: 'Review 3 cards' }))
    expect(router.state.location.pathname).toBe('/review/today')
    expect(await screen.findByText('0 of 3 done')).toBeInTheDocument()
    await lembrar(3)
    expect(screen.getByText('3 of 3 right the first time')).toBeInTheDocument()
    fireEvent.click(botao('Back to tasks'))
    await esperar(50)
    expect(screen.queryByRole('link', { name: /^Review \d/ })).toBeNull()
  })

  it('fica fora da contagem de tarefas, e um cartão só vem no singular', async () => {
    save({
      tasks: [{ id: 'a', title: 'Ler', todaySince: TODAY }],
      cards: [pessoal('a')],
      cardReviews: { a: record() },
    })
    abrir()
    expect(await row('Review 1 card')).toBeInTheDocument()
    expect(screen.getByText('0 of 1 done')).toBeInTheDocument()
  })

  it.each([
    ['sem nenhuma tarefa', []],
    [
      'só com tarefas de outros dias concluídas',
      [{ id: 'a', title: 'Ler', completed: true, completedAt: '2026-12-20T12:00:00.000Z' }],
    ],
  ])('aparece em Today %s', async (_caso, tasks) => {
    save({ tasks, cards: [pessoal('a')], cardReviews: { a: record() } })
    abrir()
    await row('Review 1 card')
    expect(
      within(screen.getByRole('region', { name: 'Today' })).getByRole('link', { name: 'Review 1 card' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Drag a task here/)).toBeNull()
  })

  it('não conta assunto escondido nem cartão que não existe mais', async () => {
    save({
      cards: [pessoal('a'), pessoal('b', { topic: 'Outro' })],
      cardReviews: { a: record(), b: record(), sumiu: record() },
      reviewPreferences: { hidden: ['Outro'] },
    })
    abrir()
    expect(await row('Review 1 card')).toBeInTheDocument()
  })

  it('uma revisão feita em outra aba atualiza a linha', async () => {
    save({ cards: [pessoal('a'), pessoal('b')], cardReviews: { a: record(), b: record() } })
    abrir()
    await row('Review 2 cards')
    const newValue = JSON.stringify({ a: record(), b: record('2027-01-05') })
    act(() =>
      window.dispatchEvent(new StorageEvent('storage', { key: 'cardReviews', newValue, storageArea: localStorage })),
    )
    expect(await row('Review 1 card')).toBeInTheDocument()
  })

  it('aparece logo depois de importar uma cópia, mesmo sem nenhuma tarefa nova', async () => {
    abrir()
    await importBackup({ cards: [pessoal('a'), pessoal('b')], cardReviews: { a: record(), b: record() } })
    expect(await row('Review 2 cards')).toBeInTheDocument()
  })

  it('ao importar, soma os cartões novos da cópia e tira os do assunto que ela esconde', async () => {
    save({ cards: [pessoal('a'), pessoal('b', { topic: 'Outro' })], cardReviews: { a: record(), b: record() } })
    abrir()
    await row('Review 2 cards')
    await importBackup({
      cards: [pessoal('c'), pessoal('d')],
      cardReviews: { c: record(), d: record() },
      reviewPreferences: { hidden: ['Outro'], levels: {} },
    })
    expect(await row('Review 3 cards')).toBeInTheDocument()
  })
})

describe('sessão do dia', () => {
  it('respeita a quantidade escolhida, e "New session" segue com os que faltam', async () => {
    const ids = Array.from({ length: 12 }, (_, i) => `c${i}`)
    save({ cards: ids.map((id) => pessoal(id)), cardReviews: Object.fromEntries(ids.map((id) => [id, record()])) })
    const { router } = abrir('/review/today')
    expect(await screen.findByText('0 of 10 done')).toBeInTheDocument()
    await lembrar(10)
    fireEvent.click(botao('New session'))
    expect(await screen.findByText('0 of 2 done')).toBeInTheDocument()
    await lembrar(2)
    fireEvent.click(botao('New session'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/review'))
  })

  it('com só perguntas abertas, usa Flashcards mesmo com outro formato escolhido', async () => {
    save({
      cards: [pessoal('a')],
      cardReviews: { a: record() },
      reviewPreferences: { format: 'multiple-choice', level: 'advanced' },
    })
    abrir('/review/today')
    await lembrar(1)
    expect(readSaved('cardReviews').a).toMatchObject({ stage: 2, lastDate: TODAY })
  })

  it('um cartão importado sem frases de True or false é revisado como flashcard', async () => {
    const options = [
      { text: 'Sim', correct: true },
      { text: 'Não', correct: false },
    ]
    save({
      cards: [{ ...pessoal('a'), options }],
      cardReviews: { a: record() },
      reviewPreferences: { format: 'true-false' },
    })
    abrir('/review/today')
    await lembrar(1)
    expect(readSaved('cardReviews').a).toMatchObject({ stage: 2, lastDate: TODAY })
  })

  it('sem vencidos, vai para o catálogo, e "End session" volta para as tarefas', async () => {
    save({ cards: [pessoal('a')], cardReviews: { a: record('2027-01-05') } })
    const empty = abrir('/review/today')
    await waitFor(() => expect(empty.router.state.location.pathname).toBe('/review'))
    empty.unmount()
    save({ cardReviews: { a: record() } })
    const { router } = abrir('/review/today')
    fireEvent.click(await screen.findByRole('button', { name: 'End session' }))
    expect(router.state.location.pathname).toBe('/')
  })
})

describe('foco na revisão', () => {
  const focus = () => within(screen.getByRole('region', { name: 'Focus timer' }))

  it('soma os minutos no resumo da semana como "Review"', async () => {
    const { router } = abrir('/review/redes')
    await screen.findByRole('button', { name: 'Start' })
    fireEvent.click(focus().getByRole('button', { name: 'Focus for 25 min' }))
    await esperar(60_000)
    expect(focus().getByRole('timer')).toHaveTextContent('24:00')
    await esperar(24 * 60_000 + 500)
    expect(focus().getByText('Ready for a short break')).toBeInTheDocument()
    expect(readSaved('focusSessions')).toMatchObject([{ taskId: 'review', title: 'Review', minutes: 25 }])
    await act(() => router.navigate('/summary'))
    expect(screen.getByRole('list', { name: 'What you did' })).toHaveTextContent('ReviewDid 125 min')
  })

  it('continua no painel da tela de tarefas, sem tarefa para concluir, e "End focus" encerra', async () => {
    const { router } = abrir('/review/redes')
    await screen.findByRole('button', { name: 'Start' })
    fireEvent.click(focus().getByRole('button', { name: 'Focus for 25 min' }))
    await act(() => router.navigate('/'))
    const painel = within(screen.getByRole('complementary', { name: 'In progress' }))
    expect(painel.getByRole('link', { name: 'Review' })).toHaveAttribute('href', '/review')
    expect(painel.queryByRole('button', { name: 'Complete task' })).toBeNull()
    fireEvent.click(painel.getByRole('button', { name: 'Pause' }))
    fireEvent.click(painel.getByRole('button', { name: 'End focus' }))
    expect(screen.queryByRole('complementary', { name: 'In progress' })).toBeNull()
    expect(readSaved('focusSessions')).toBeNull()
  })
})
