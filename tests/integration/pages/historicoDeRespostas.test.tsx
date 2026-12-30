import { act, fireEvent, render, screen } from '@testing-library/react'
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
beforeAll(async () => {
  cards = (await loadReadyCards()).filter(({ topic, type }) => topic === 'redes' && type === 'options').slice(0, 10)
})
beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2027, 2, 10, 9, 0))
  const vencido = { stage: 4, dueDate: '2027-03-10', lastDate: '2027-02-08', reviews: 5, misses: 0 }
  localStorage.setItem('cardReviews', JSON.stringify(Object.fromEntries(cards.map(({ id }) => [id, vencido]))))
})
afterEach(() => vi.useRealTimers())

const sem = (text: string) => text.replaceAll('`', '')
const reviewAnswers = () => readSaved('reviewAnswers') ?? []
const clicar = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const passar = (seconds: number) => act(() => vi.advanceTimersByTime(seconds * 1000))
const cartaoDaTela = () =>
  cards.find(({ question }) => sem(question) === screen.getByRole('heading', { level: 2 }).textContent)!
const answer = (acertar: boolean) =>
  clicar(sem(cartaoDaTela().options.find(({ correct }) => correct === acertar)!.text))

async function begin(preferences?: Partial<ReviewPreferences>) {
  localStorage.setItem('reviewPreferences', JSON.stringify({ ...DEFAULT_PREFERENCES, ...preferences }))
  await act(async () => {
    render(
      <AppProviders>
        <MemoryRouter initialEntries={['/review/redes']}>
          <Routes>
            <Route path="/review/:topic?" element={<ReviewPage load={async () => cards} />} />
          </Routes>
        </MemoryRouter>
      </AppProviders>,
    )
  })
  clicar('Start')
}

describe('histórico de respostas', () => {
  it('10 cartões vencidos, com 2 erros repetidos no fim, geram 10 registros', async () => {
    await begin({ format: 'multiple-choice' })
    for (let i = 0; i < 12; i += 1) {
      passar(2)
      answer(i >= 2)
      clicar('Next')
    }
    expect(screen.getByRole('heading', { name: 'Session complete' })).toBeInTheDocument()
    expect(reviewAnswers()).toHaveLength(10)
    expect(reviewAnswers().filter(({ correct }) => !correct)).toHaveLength(2)
    expect(new Set(reviewAnswers().map(({ cardId }) => cardId)).size).toBe(10)
  })

  it.each([true, false])('mede quanto a resposta levou, com o tempo por questão ligado: %s', async (timed) => {
    await begin({ format: 'multiple-choice', timed })
    const { id } = cartaoDaTela()
    passar(8)
    answer(true)
    passar(20)
    clicar('Next')
    passar(3)
    answer(true)
    expect(reviewAnswers()).toMatchObject([
      { cardId: id, correct: true, format: 'multiple-choice', days: 30, ms: 8000 },
      { ms: 3000 },
    ])
  })

  it('no flashcard, a medida para ao virar o cartão', async () => {
    await begin({ format: 'flashcards' })
    passar(6)
    clicar('Show answer')
    passar(40)
    clicar('I forgot')
    expect(reviewAnswers()).toMatchObject([{ correct: false, format: 'flashcards', ms: 6000 }])
  })

  it('no flashcard com o tempo esgotado, vale o que a pessoa disser', async () => {
    await begin({ format: 'flashcards', timed: true })
    passar(31)
    clicar('I knew it')
    expect(reviewAnswers()).toMatchObject([{ correct: true, ms: 30000 }])
  })

  it('encerrar a sessão sem responder não gera registro', async () => {
    await begin({ format: 'multiple-choice' })
    passar(5)
    clicar('End session')
    expect(reviewAnswers()).toEqual([])
  })
})
