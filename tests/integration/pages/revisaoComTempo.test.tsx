import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/AppProviders'
import { loadReadyCards } from '@/cards/catalog'
import { DEFAULT_PREFERENCES } from '@/cards/storage'
import ReviewPage from '@/pages/ReviewPage'
import { readSaved } from '../../helpers/readSaved'
import type { Card } from '@/cards/model'
import type { ReviewPreferences } from '@/cards/model'

let cards: Card[]
let readyCards: Card[]
beforeAll(async () => {
  readyCards = (await loadReadyCards()).filter(({ topic }) => topic === 'redes').slice(0, 2)
})
beforeEach(() => {
  cards = readyCards
  localStorage.clear()
  vi.useFakeTimers()
})
afterEach(() => vi.useRealTimers())

const load = async () => cards
const clicar = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const passar = (seconds: number) => act(() => vi.advanceTimersByTime(seconds * 1000))
const limit = () => within(screen.getByRole('group', { name: 'Time limit' }))
const resultado = () => screen.getByRole('status', { name: 'Result' })

async function abrir(preferences?: Partial<ReviewPreferences>) {
  localStorage.setItem('reviewPreferences', JSON.stringify({ ...DEFAULT_PREFERENCES, ...preferences }))
  await act(async () => {
    render(
      <AppProviders>
        <MemoryRouter initialEntries={['/review/redes']}>
          <Routes>
            <Route path="/review/:topic?" element={<ReviewPage load={load} />} />
          </Routes>
        </MemoryRouter>
      </AppProviders>,
    )
  })
}

async function begin(preferences?: Partial<ReviewPreferences>) {
  await abrir({ timed: true, ...preferences })
  clicar('Start')
}

describe('tempo por questão', () => {
  it('começa desligado, sem relógio na sessão', async () => {
    await abrir({ timed: undefined })
    expect(limit().getByRole('radio', { name: 'Off' })).toBeChecked()
    clicar('Start')
    expect(screen.queryByText('30 s')).toBeNull()
    passar(300)
    expect(screen.getByRole('button', { name: 'Show answer' })).toBeInTheDocument()
  })

  it('a pessoa liga, vê quantos segundos terá, e o app lembra', async () => {
    await abrir({ format: 'true-false' })
    expect(screen.queryByText('15 seconds per card')).toBeNull()
    fireEvent.click(limit().getByRole('radio', { name: 'On' }))
    expect(screen.getByText('15 seconds per card')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: 'Multiple choice' }))
    expect(screen.getByText('30 seconds per card')).toBeInTheDocument()
    expect(readSaved('reviewPreferences').timed).toBe(true)
  })

  it.each([
    ['true-false', 15],
    ['multiple-choice', 30],
  ] as const)(
    'em %s, %i segundos sem resposta mostram a explicação, e o cartão novo continua novo',
    async (format, seconds) => {
      await begin({ format })
      expect(screen.getByText(`${seconds} s`)).toBeInTheDocument()
      passar(seconds - 1)
      expect(readSaved('cardReviews')).toBeNull()
      passar(1)
      expect(resultado()).toHaveTextContent('Time is up')
      expect(within(screen.getByRole('list', { name: 'Why' })).getAllByRole('listitem')).toHaveLength(4)
      expect(screen.queryByText('Your answer')).toBeNull()
      expect(readSaved('cardReviews')).toBeNull()
      passar(60)
      expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument()
    },
  )

  it.each([
    ['true-false', 15],
    ['multiple-choice', 30],
  ] as const)('em %s, o cartão vencido mantém o passo, volta amanhã e se repete na sessão', async (format, seconds) => {
    vi.setSystemTime(new Date(2027, 2, 10, 9, 0))
    const vencido = { stage: 4, dueDate: '2027-03-10', lastDate: '2027-02-08', reviews: 6, misses: 1 }
    cards = cards.slice(0, 1)
    const { id, options } = cards[0]
    localStorage.setItem('cardReviews', JSON.stringify({ [id]: vencido }))
    await begin({ format })
    passar(seconds)
    const adiado = { [id]: { ...vencido, dueDate: '2027-03-11', lastDate: '2027-03-10' } }
    expect(readSaved('cardReviews')).toEqual(adiado)

    clicar('Next')
    expect(screen.getByText('0 of 1 done')).toBeInTheDocument()
    const correct = options.find((option) => option.correct)!.text.replaceAll('`', '')
    if (format === 'multiple-choice') clicar(correct)
    else {
      const trueOne = options.find((option) => option.correct)!.statement.replaceAll('`', '')
      clicar(screen.getByRole('heading', { level: 2 }).textContent === trueOne ? 'True' : 'False')
    }
    expect(resultado()).toHaveTextContent('Correct')
    expect(readSaved('cardReviews')).toEqual(adiado)

    clicar('Next')
    expect(screen.getByText('0 of 1 right the first time')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Worth reading again' })).toBeInTheDocument()
  })

  it('um toque que chega junto com o fim do tempo não vale como resposta', async () => {
    await begin({ format: 'true-false' })
    const verdadeiro = screen.getByRole('button', { name: 'True' })
    // Sem esperar a tela mudar entre o fim do tempo e o toque
    act(() => {
      vi.advanceTimersByTime(15_000)
      verdadeiro.click()
    })
    expect(resultado()).toHaveTextContent('Time is up')
    expect(readSaved('cardReviews')).toBeNull()
  })

  it('em flashcards, o fim do tempo vira o cartão e espera a pessoa', async () => {
    await begin({ format: 'flashcards' })
    passar(30)
    expect(screen.getByText('Time is up')).toBeInTheDocument()
    expect(readSaved('cardReviews')).toBeNull()
    clicar('I knew it')
    expect(Object.values(readSaved('cardReviews'))).toMatchObject([{ stage: 1, misses: 0 }])
    expect(screen.getByText('30 s')).toBeInTheDocument()
  })

  it('responder para o tempo, e o próximo cartão começa do zero', async () => {
    await begin({ format: 'true-false' })
    passar(5)
    clicar('True')
    const before = resultado().textContent
    passar(60)
    expect(resultado()).toHaveTextContent(before)
    expect(screen.getByText('10 s')).toBeInTheDocument()
    clicar('Next')
    expect(screen.getByText('15 s')).toBeInTheDocument()
  })

  it('avisa o leitor de tela uma vez, aos 5 segundos', async () => {
    await begin({ format: 'true-false' })
    const notice = screen.getByRole('status', { name: 'Time left' })
    passar(9)
    expect(notice).toBeEmptyDOMElement()
    passar(1)
    expect(notice).toHaveTextContent('5 seconds left')
    passar(3)
    expect(notice).toHaveTextContent('5 seconds left')
  })
})
