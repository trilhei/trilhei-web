import { act, fireEvent, render, screen, within } from '@testing-library/react'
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

const ENDERECO = '/review/path/concorrencia'
const { concepts } = PATHS[0]
let cards: Card[]
beforeAll(async () => {
  cards = await loadReadyCards()
})
beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

const acertar = (...themes: string[]) => {
  const ofTheme = cards.filter(({ theme }) => themes.includes(theme))
  const record = { stage: 1, dueDate: '2099-01-01', lastDate: '2026-12-30', reviews: 1, misses: 0 }
  localStorage.setItem('cardReviews', JSON.stringify(Object.fromEntries(ofTheme.map(({ id }) => [id, record]))))
}

async function abrir() {
  const app = renderApp(ENDERECO)
  const items = within(await screen.findByRole('list', { name: 'Topics in this path' })).getAllByRole('listitem')
  return { ...app, items }
}

describe('trilha', () => {
  it('Review mostra a trilha em um bloco, que a abre', async () => {
    const { router } = renderApp('/review')
    const bloco = await screen.findByRole('link', { name: /^Concurrency in practice/ })
    expect(bloco).toHaveTextContent('Concurrency in practiceA path with 6 topics')
    await userEvent.click(bloco)
    expect(router.state.location.pathname).toBe(ENDERECO)
    expect(screen.getByRole('heading', { level: 1, name: 'Concurrency in practice' })).toBeInTheDocument()
  })

  it('lista os conceitos na ordem, com o assunto, e sugere o primeiro', async () => {
    const { items } = await abrir()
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
    const { router } = await abrir()
    await userEvent.click(screen.getByRole('link', { name: /Falhas entre serviços/ }))
    expect(await screen.findByRole('radio', { name: 'Falhas entre serviços' })).toBeChecked()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('button', { name: 'Start' })).toBeEnabled()
    await userEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(router.state.location.pathname).toBe(ENDERECO)
    await userEvent.click(await screen.findByRole('button', { name: 'Back' }))
    expect(router.state.location.pathname).toBe('/review')
  })

  it('diz a situação com palavras, e a sugestão pula o que está firme', async () => {
    acertar('Processos e threads', 'Transações')
    const cardReviews = readSaved('cardReviews')
    const umDeMemoria = cards.find(({ theme }) => theme === 'Memória')!.id
    localStorage.setItem(
      'cardReviews',
      JSON.stringify({ ...cardReviews, [umDeMemoria]: { ...Object.values(cardReviews)[0], stage: 0, misses: 1 } }),
    )
    const { items } = await abrir()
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
    acertar(...concepts.map(({ theme }) => theme))
    const { items } = await abrir()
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
        <MemoryRouter initialEntries={[ENDERECO]}>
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
    await abrir()
    expect(localStorage.getItem('cardReviews')).toBeNull()
    expect(readSaved('goals') ?? []).toEqual([])
  })
})

describe('seguir a trilha', () => {
  const botao = (name: string) => screen.getByRole('button', { name })
  const topico = (name: string | RegExp) => screen.getByRole('checkbox', { name })
  const clicar = (name: string) => fireEvent.click(botao(name))

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 29, 9, 0))
  })
  afterEach(() => vi.useRealTimers())

  async function abrirFormulario() {
    const app = await abrir()
    clicar('Follow this path')
    return app
  }

  it('sugere o mês, uma etapa por dia útil e só o que ainda não está firme', async () => {
    acertar('Processos e threads', 'Transações')
    await abrirFormulario()
    for (const name of ['Month', 'This month, until Dec 31', '1 step'])
      expect(screen.getByRole('radio', { name: name })).toBeChecked()
    for (const day of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']) expect(topico(day)).toBeChecked()
    for (const day of ['Sat', 'Sun']) expect(topico(day)).not.toBeChecked()
    const topicos = within(screen.getByRole('group', { name: 'Topics' })).getAllByRole<HTMLInputElement>('checkbox')
    expect(topicos.map(({ checked }) => checked)).toEqual([false, true, true, true, false, true])
    expect(topicos[0].closest('label')).toHaveTextContent('Processos e threadsSolid')
    expect(screen.getByRole('form', { name: 'Follow this path' })).toHaveFocus()
  })

  it('salvar cria a meta só com os marcados, na ordem da trilha, e abre a meta', async () => {
    const { router } = await abrirFormulario()
    // Marcar de novo não pode levar o conceito para o fim
    for (const name of ['Processos e threads', 'Memória', 'Transações', 'Memória']) fireEvent.click(topico(name))
    fireEvent.click(screen.getByRole('radio', { name: 'Next month, until Jan 31, 2027' }))
    fireEvent.click(topico('Fri'))
    clicar('Save')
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
    acertar(...concepts.map(({ theme }) => theme))
    await abrirFormulario()
    expect(screen.queryByRole('alert')).toBeNull()
    clicar('Save')
    expect(screen.getByRole('alert')).toHaveTextContent('Choose at least one topic.')
    expect(readSaved('goals') ?? []).toEqual([])
    fireEvent.click(topico(/^Memória/))
    expect(screen.queryByRole('alert')).toBeNull()
    clicar('Save')
    expect(readSaved('goals')[0].modules[0].steps).toHaveLength(1)
  })

  it('Cancel volta para a lista e não cria nada', async () => {
    await abrirFormulario()
    clicar('Cancel')
    expect(screen.getByRole('list', { name: 'Topics in this path' })).toBeInTheDocument()
    expect(botao('Follow this path')).toBeInTheDocument()
    expect(readSaved('goals') ?? []).toEqual([])
  })

  it('com a meta aberta, mostra "Open goal" e sugere a próxima etapa dela. Undo a devolve', async () => {
    acertar('Transações')
    const cardReviews = localStorage.getItem('cardReviews')
    const { router } = await abrirFormulario()
    clicar('Save')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Step done: Processos e threads' }))
    await act(() => router.navigate(ENDERECO))
    const item = (await screen.findByText('Suggested next')).closest('li')
    expect(item).toHaveTextContent('Memória')
    expect(screen.queryByRole('button', { name: 'Follow this path' })).toBeNull()

    clicar('Open goal')
    expect(router.state.location.pathname).toBe(`/goals/${readSaved('goals')[0].id}`)
    clicar('Delete goal')
    await act(() => router.navigate(ENDERECO))
    expect(await screen.findByRole('button', { name: 'Follow this path' })).toBeInTheDocument()
    clicar('Undo')
    expect(botao('Open goal')).toBeInTheDocument()
    expect(localStorage.getItem('cardReviews')).toBe(cardReviews)
  })

  it('concluir a meta volta a oferecer a trilha', async () => {
    const { router } = await abrirFormulario()
    clicar('Save')
    for (const { theme } of concepts) fireEvent.click(screen.getByRole('checkbox', { name: `Step done: ${theme}` }))
    clicar('Complete goal')
    await act(() => router.navigate(ENDERECO))
    expect(await screen.findByRole('button', { name: 'Follow this path' })).toBeInTheDocument()
  })
})
