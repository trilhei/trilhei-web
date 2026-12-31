import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/AppProviders'
import { loadReadyCards } from '@/cards/catalog'
import { PATHS } from '@/cards/paths'
import PathPage from '@/pages/PathPage'
import { renderApp } from '../../helpers/renderApp'
import { readSaved } from '../../helpers/readSaved'
import type { Card } from '@/cards/model'
import { render } from '../../helpers/render'

const ADDRESS = '/review/path/concorrencia'
const { concepts } = PATHS[0]
let cards: Card[]
beforeAll(async () => {
  cards = await loadReadyCards()
})
beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

const answerRight = (...themes: string[]) => {
  const ofTheme = cards.filter(({ theme }) => themes.includes(theme))
  const record = { stage: 1, dueDate: '2099-01-01', lastDate: '2026-12-30', reviews: 1, misses: 0 }
  localStorage.setItem('cardReviews', JSON.stringify(Object.fromEntries(ofTheme.map(({ id }) => [id, record]))))
}

async function open() {
  const app = renderApp(ADDRESS)
  const items = within(await screen.findByRole('list', { name: 'Topics in this path' })).getAllByRole('listitem')
  return { ...app, items }
}

describe('trilha', () => {
  it('Review mostra a trilha em um bloco, que a abre', async () => {
    const { router } = renderApp('/review')
    const block = await screen.findByRole('link', { name: /^Concurrency in practice/ })
    expect(block).toHaveTextContent('Concurrency in practiceA path with 6 topics')
    await userEvent.click(block)
    expect(router.state.location.pathname).toBe(ADDRESS)
    expect(screen.getByRole('heading', { level: 1, name: 'Concurrency in practice' })).toBeInTheDocument()
  })

  it('lista os conceitos na ordem, com o assunto, e sugere o primeiro', async () => {
    const { items } = await open()
    expect(items.map((item) => item.textContent)).toEqual([
      '1Processos e threadsOperating systemsSuggested next',
      '2MemóriaOperating systems',
      '3ConcorrênciaOperating systems',
      '4Tarefas ao mesmo tempoPython',
      '5TransaçõesDatabases',
      '6Falhas entre serviçosSoftware engineering',
    ])
    expect(screen.getByText('Memória')).toHaveAttribute('lang', 'pt-BR')
  })

  it('sem nenhuma resposta, o último conceito abre com o tema marcado, e Back volta para a trilha', async () => {
    const { router } = await open()
    await userEvent.click(screen.getByRole('link', { name: /Falhas entre serviços/ }))
    expect(await screen.findByRole('radio', { name: 'Falhas entre serviços' })).toBeChecked()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('button', { name: 'Start' })).toBeEnabled()
    await userEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(router.state.location.pathname).toBe(ADDRESS)
    await userEvent.click(await screen.findByRole('button', { name: 'Back' }))
    expect(router.state.location.pathname).toBe('/review')
  })

  it('diz a situação com palavras, e a sugestão pula o que está firme', async () => {
    answerRight('Processos e threads', 'Transações')
    const cardReviews = readSaved('cardReviews')
    const memoryCardId = cards.find(({ theme }) => theme === 'Memória')!.id
    localStorage.setItem(
      'cardReviews',
      JSON.stringify({ ...cardReviews, [memoryCardId]: { ...Object.values(cardReviews)[0], stage: 0, misses: 1 } }),
    )
    const { items } = await open()
    expect(items.map((item) => item.textContent.match(/Solid|Learning/)?.[0])).toEqual([
      'Solid',
      'Learning',
      undefined,
      undefined,
      'Solid',
      undefined,
    ])
    expect(items.filter((item) => item.textContent.includes('Suggested next'))).toEqual([items[1]])
  })

  it('com tudo firme, não sugere nem comemora', async () => {
    answerRight(...concepts.map(({ theme }) => theme))
    const { items } = await open()
    expect(items.every((item) => item.textContent.includes('Solid'))).toBe(true)
    expect(screen.queryByText('Suggested next')).toBeNull()
  })

  it('uma trilha que não existe volta para Review', async () => {
    const { router } = renderApp('/review/path/outra')
    await screen.findByRole('link', { name: /^All topics/ })
    expect(router.state.location.pathname).toBe('/review')
  })

  it('se os cartões não carregam, avisa e permite tentar de novo', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const load = vi.fn().mockRejectedValueOnce(new Error('sem rede')).mockResolvedValue(cards)
    render(
      <AppProviders>
        <MemoryRouter initialEntries={[ADDRESS]}>
          <Routes>
            <Route path="/review/path/:pathId" element={<PathPage load={load} />} />
          </Routes>
        </MemoryRouter>
      </AppProviders>,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the cards.')
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('list', { name: 'Topics in this path' })).toBeInTheDocument()
  })

  it('abrir a trilha não grava nada', async () => {
    await open()
    expect(localStorage.getItem('cardReviews')).toBeNull()
    expect(readSaved('goals') ?? []).toEqual([])
  })
})

describe('seguir a trilha', () => {
  const buttonOf = (name: string) => screen.getByRole('button', { name })
  const topicBox = (name: string | RegExp) => screen.getByRole('checkbox', { name })
  const clickOn = (name: string) => fireEvent.click(buttonOf(name))

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 29, 9, 0))
  })
  afterEach(() => vi.useRealTimers())

  async function openForm() {
    const app = await open()
    clickOn('Follow this path')
    return app
  }

  it('sugere o mês, uma etapa por dia útil e só o que ainda não está firme', async () => {
    answerRight('Processos e threads', 'Transações')
    await openForm()
    for (const name of ['Month', 'This month, until Dec 31', '1 step'])
      expect(screen.getByRole('radio', { name: name })).toBeChecked()
    for (const day of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']) expect(topicBox(day)).toBeChecked()
    for (const day of ['Sat', 'Sun']) expect(topicBox(day)).not.toBeChecked()
    const topicBoxes = within(screen.getByRole('group', { name: 'Topics' })).getAllByRole<HTMLInputElement>('checkbox')
    expect(topicBoxes.map(({ checked }) => checked)).toEqual([false, true, true, true, false, true])
    expect(topicBoxes[0].closest('label')).toHaveTextContent('Processos e threadsSolid')
    expect(screen.getByRole('form', { name: 'Follow this path' })).toHaveFocus()
  })

  it('salvar cria a meta só com os marcados, na ordem da trilha, e abre a meta', async () => {
    const { router } = await openForm()
    // Marcar de novo não pode levar o conceito para o fim
    for (const name of ['Processos e threads', 'Memória', 'Transações', 'Memória']) fireEvent.click(topicBox(name))
    fireEvent.click(screen.getByRole('radio', { name: 'Next month, until Jan 31, 2027' }))
    fireEvent.click(topicBox('Fri'))
    clickOn('Save')
    const [goal, ...others] = readSaved('goals')
    expect(others).toEqual([])
    expect(goal).toMatchObject({
      name: 'Concurrency in practice',
      pathId: 'concorrencia',
      period: 'month',
      endDate: '2027-01-31',
      pace: { perDay: 1, days: [1, 2, 3, 4] },
    })
    expect(goal.modules.map(({ name }) => name)).toEqual([''])
    expect(goal.modules[0].steps.map(({ title, conceptId }) => [title, conceptId])).toEqual([
      ['Memória', 'so-memoria'],
      ['Concorrência', 'so-concorrencia'],
      ['Tarefas ao mesmo tempo', 'py-tarefas'],
      ['Falhas entre serviços', 'eng-falhas'],
    ])
    expect(router.state.location.pathname).toBe(`/goals/${goal.id}`)
    expect(readSaved('tasks').map(({ title }) => title)).toEqual(['Memória'])
  })

  it('sem nenhum conceito marcado, diz o motivo e não cria nada', async () => {
    answerRight(...concepts.map(({ theme }) => theme))
    await openForm()
    expect(screen.queryByRole('alert')).toBeNull()
    clickOn('Save')
    expect(screen.getByRole('alert')).toHaveTextContent('Choose at least one topic.')
    expect(readSaved('goals') ?? []).toEqual([])
    fireEvent.click(topicBox(/^Memória/))
    expect(screen.queryByRole('alert')).toBeNull()
    clickOn('Save')
    expect(readSaved('goals')[0].modules[0].steps).toHaveLength(1)
  })

  it('Cancel volta para a lista e não cria nada', async () => {
    await openForm()
    clickOn('Cancel')
    expect(screen.getByRole('list', { name: 'Topics in this path' })).toBeInTheDocument()
    expect(buttonOf('Follow this path')).toBeInTheDocument()
    expect(readSaved('goals') ?? []).toEqual([])
  })

  it('com a meta aberta, mostra "Open goal" e sugere a próxima etapa dela. Undo a devolve', async () => {
    answerRight('Transações')
    const cardReviews = localStorage.getItem('cardReviews')
    const { router } = await openForm()
    clickOn('Save')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Step done: Processos e threads' }))
    await act(() => router.navigate(ADDRESS))
    const item = (await screen.findByText('Suggested next')).closest('li')
    expect(item).toHaveTextContent('Memória')
    expect(screen.queryByRole('button', { name: 'Follow this path' })).toBeNull()

    clickOn('Open goal')
    expect(router.state.location.pathname).toBe(`/goals/${readSaved('goals')[0].id}`)
    clickOn('Delete goal')
    await act(() => router.navigate(ADDRESS))
    expect(await screen.findByRole('button', { name: 'Follow this path' })).toBeInTheDocument()
    clickOn('Undo')
    expect(buttonOf('Open goal')).toBeInTheDocument()
    expect(localStorage.getItem('cardReviews')).toBe(cardReviews)
  })

  it('concluir a meta volta a oferecer a trilha', async () => {
    const { router } = await openForm()
    clickOn('Save')
    for (const { theme } of concepts) fireEvent.click(screen.getByRole('checkbox', { name: `Step done: ${theme}` }))
    clickOn('Complete goal')
    await act(() => router.navigate(ADDRESS))
    expect(await screen.findByRole('button', { name: 'Follow this path' })).toBeInTheDocument()
  })
})
