import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { renderApp } from '../../helpers/renderApp'
import type { AnswerRecord } from '@/cards/answers'
import type { CardReview } from '@/cards/schedule'

const TODAY = '2026-12-29'
const PORT = 'fill-docker-run-port'
const record = (stage = 1, dueDate = TODAY) => ({ stage, dueDate, lastDate: '2026-12-20', reviews: 1, misses: 0 })
const save = (data: object) =>
  Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value)))
const saved = <T,>(key: string) => JSON.parse(localStorage.getItem(key) ?? 'null') as T
const reviewOf = (id: string) => saved<Record<string, CardReview>>('cardReviews')[id]
const answers = () => saved<AnswerRecord[] | null>('reviewAnswers') ?? []
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const open = (path: string) => renderApp(path, { alerts: fakeAlerts() })
const field = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Missing part' })
const type = (value: string) => fireEvent.change(field(), { target: { value } })
const line = () => screen.getByRole('group', { name: 'Line to complete' })

async function practice(reviews: Record<string, CardReview>) {
  save({ cardReviews: reviews })
  const app = open('/review/blanks')
  await screen.findByRole('button', { name: 'Show answer' })
  return app
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date(2026, 11, 29, 9, 0))
  localStorage.clear()
})
afterEach(() => vi.useRealTimers())

describe('LACUNA-01: completar com peças', () => {
  it('1, 3 e 6: tocar nas peças certas mostra "Correct" e a linha, sem a explicação, e volta em 7 dias', async () => {
    await practice({ [PORT]: record(1) })
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(within(line()).getByText('Space 1 of 2, empty')).toBeInTheDocument()
    press('-p')
    expect(within(line()).queryByText('Space 1 of 2, empty')).toBeNull()
    press('8080:80')
    press('Check')
    expect(screen.getByRole('status', { name: 'Result' })).toHaveTextContent('Correct')
    expect(line().textContent).toBe('$ docker run -d -p 8080:80 nginx')
    expect(screen.queryByText(/liga as portas/)).toBeNull()
    expect(reviewOf(PORT)).toMatchObject({ stage: 2, dueDate: '2027-01-05', misses: 0 })
    expect(answers()).toMatchObject([{ cardId: PORT, format: 'fill-blank', correct: true }])
  })

  it('4: "Clear" esvazia, e uma peça usada não entra duas vezes', async () => {
    await practice({ [PORT]: record() })
    press('-p')
    press('-p')
    expect(within(line()).getByText('Space 2 of 2, empty')).toBeInTheDocument()
    press('Clear')
    expect(within(line()).getByText('Space 1 of 2, empty')).toBeInTheDocument()
  })

  it('5: "Check" com um espaço vazio pede para completar e não grava nada', async () => {
    await practice({ [PORT]: record() })
    press('-p')
    press('Check')
    expect(screen.getByRole('alert')).toHaveTextContent('Fill every space first')
    expect(reviewOf(PORT)).toEqual(record())
    press('8080:80')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('7: errar mostra a linha certa, a explicação e a fonte, e volta amanhã', async () => {
    await practice({ [PORT]: record() })
    press('-p')
    press('80:8080')
    press('Check')
    expect(screen.getByRole('status', { name: 'Result' })).toHaveTextContent('Not quite')
    expect(line()).toHaveTextContent('docker run -d -p 8080:80 nginx')
    expect(screen.getByText(/liga as portas/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Source/ })).toHaveAttribute('href', expect.stringContaining('https://'))
    expect(reviewOf(PORT)).toMatchObject({ stage: 0, dueDate: '2026-12-30', misses: 1 })
  })

  it('o aviso de completar some quando a pessoa pede a resposta', async () => {
    await practice({ [PORT]: record() })
    press('Check')
    expect(screen.getByRole('alert')).toBeInTheDocument()
    press('Show answer')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('7: "Show answer" conta como erro', async () => {
    await practice({ [PORT]: record() })
    press('Show answer')
    expect(screen.getByText(/liga as portas/)).toBeInTheDocument()
    expect(screen.queryByText('Not quite')).toBeNull()
    expect(reviewOf(PORT)).toMatchObject({ stage: 0, misses: 1 })
  })
})

describe('LACUNA-02: digitar o que já foi treinado', () => {
  it('1 e 3: com 7 dias mostra o campo, aceita outra forma certa e volta em 15 dias', async () => {
    await practice({ [PORT]: record(2) })
    expect(screen.queryByRole('button', { name: '-p' })).toBeNull()
    type('--publish  8080:80')
    fireEvent.submit(field())
    expect(screen.getByRole('status', { name: 'Result' })).toHaveTextContent('Correct')
    expect(reviewOf(PORT)).toMatchObject({ stage: 3, dueDate: '2027-01-13' })
  })

  it('o teclado do celular não corrige nem põe maiúscula', async () => {
    await practice({ [PORT]: record(2) })
    expect(field()).toHaveAttribute('autocapitalize', 'none')
    expect(field()).toHaveAttribute('autocorrect', 'off')
    expect(field()).toHaveAttribute('spellcheck', 'false')
    expect(field()).toHaveAttribute('autocomplete', 'off')
  })

  it('5: o campo vazio pede a resposta, sem contar erro', async () => {
    await practice({ [PORT]: record(2) })
    type('   ')
    press('Check')
    expect(screen.getByRole('alert')).toHaveTextContent('Type the missing part first')
    expect(reviewOf(PORT)).toEqual(record(2))
  })

  it.each([
    ['7: "Just a typo" conta como acerto', 'Just a typo', { stage: 3, misses: 0 }],
    ['8: "I missed it" conta como erro', 'I missed it', { stage: 0, misses: 1 }],
  ])('6 e %s, e nada é gravado antes da escolha', async (_case, choice, expected) => {
    await practice({ [PORT]: record(2) })
    type('-p 8080:08')
    press('Check')
    expect(screen.getByText('-p 8080:08')).toBeInTheDocument()
    expect(screen.getByText('-p 8080:80')).toBeInTheDocument()
    expect(screen.getByText(/liga as portas/)).toBeInTheDocument()
    expect(reviewOf(PORT)).toEqual(record(2))
    press(choice)
    expect(reviewOf(PORT)).toMatchObject(expected)
    expect(answers()).toHaveLength(1)
  })

  it('LACUNA-03.3: o errado volta no fim com peças, e a data não muda de novo', async () => {
    await practice({ [PORT]: record(2) })
    press('Show answer')
    press('Next')
    press('-p')
    press('8080:80')
    press('Check')
    press('Next')
    expect(screen.getByText('0 of 1 right the first time')).toBeInTheDocument()
    // SAIR-01.4: no fim, o botão de sair não aparece mais
    expect(screen.queryByRole('button', { name: 'End session' })).toBeNull()
    expect(screen.getByText('docker run -d -p 8080:80 nginx')).toBeInTheDocument()
    expect(reviewOf(PORT)).toMatchObject({ stage: 0, dueDate: '2026-12-30', reviews: 2, misses: 1 })
    expect(answers()).toHaveLength(1)
  })
})

describe('LACUNA-03: voltar na hora certa', () => {
  const card = (id: string) => ({ id, topic: 'Culinaria', question: `Pergunta ${id}`, answer: 'Resposta' })

  it('4 e 6: Today separa cartões de exercícios, e a linha abre só os exercícios e some depois', async () => {
    save({ cards: [card('a'), card('b')], cardReviews: { a: record(), b: record(), [PORT]: record() } })
    const { router } = open('/')
    const today = await screen.findByRole('region', { name: 'Today' })
    expect(await within(today).findByRole('link', { name: 'Review 2 cards' })).toBeInTheDocument()
    fireEvent.click(await within(today).findByRole('link', { name: 'Fill in 1 blank' }))
    expect(router.state.location.pathname).toBe('/review/blanks')
    expect(await screen.findByText('0 of 1 done')).toBeInTheDocument()
    press('-p')
    press('8080:80')
    press('Check')
    press('Next')
    press('Back to tasks')
    expect(await screen.findByRole('link', { name: 'Review 2 cards' })).toBeInTheDocument()
    await act(() => vi.advanceTimersByTimeAsync(50))
    expect(screen.queryByRole('link', { name: /^Fill in/ })).toBeNull()
  })

  it('4: no plural, e com exercício vencido sem nenhum cartão', async () => {
    save({ cardReviews: { [PORT]: record(), 'fill-git-revert': record() } })
    open('/')
    expect(await screen.findByRole('link', { name: 'Fill in 2 blanks' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^Review \d/ })).toBeNull()
  })

  it('5 e 7: assunto escondido, data futura e exercício retirado do app ficam fora de Today', async () => {
    save({
      reviewPreferences: { hidden: ['docker'] },
      cardReviews: {
        [PORT]: record(),
        'fill-git-revert': record(),
        'fill-git-add-patch': record(1, '2027-01-02'),
        'fill-git-retirado': record(),
      },
    })
    open('/')
    expect(await screen.findByRole('link', { name: 'Fill in 1 blank' })).toBeInTheDocument()
  })

  it('sem nada vencido, o endereço leva ao catálogo', async () => {
    const { router } = open('/review/blanks')
    await waitFor(() => expect(router.state.location.pathname).toBe('/review'))
  })

  it('6: "Review N cards" não traz exercício', async () => {
    save({ cards: [card('a')], cardReviews: { a: record(), [PORT]: record() } })
    open('/review/today')
    expect(await screen.findByText('0 of 1 done')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Pergunta a' })).toBeInTheDocument()
  })
})

describe('começar por um assunto', () => {
  const choose = async () => fireEvent.click(await screen.findByRole('radio', { name: 'Fill in the blank' }))

  it('UC-01: em Docker, o formato esconde as escolhas dos cartões e traz os 10 com peças', async () => {
    open('/review/docker')
    await choose()
    for (const name of ['Theme', 'Level', 'Cards', 'Time limit']) {
      expect(screen.queryByRole('group', { name })).toBeNull()
    }
    press('Start')
    expect(await screen.findByText('0 of 10 done')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(saved<{ format: string } | null>('reviewPreferences')?.format).not.toBe('fill-blank')
    press('End session')
    expect(screen.queryByRole('button', { name: 'End session' })).toBeNull()
    expect(await screen.findByRole('radio', { name: 'Fill in the blank' })).toBeChecked()
  })

  it('voltar para outro formato traz as escolhas de novo', async () => {
    open('/review/docker')
    await choose()
    fireEvent.click(screen.getByRole('radio', { name: 'Multiple choice' }))
    expect(screen.getByRole('group', { name: 'Level' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Fill in the blank' })).not.toBeChecked()
  })

  it.each(['/review/redes', '/review/all'])('%s não oferece o formato', async (path) => {
    open(path)
    expect(await screen.findByRole('radio', { name: 'Flashcards' })).toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: 'Fill in the blank' })).toBeNull()
  })

  it('com tudo em dia, avisa que é treino e não muda a data', async () => {
    const { default: docker } = await import('@/exercises/ready/docker.json')
    const later = Object.fromEntries(docker.map(({ id }) => [id, record(1, '2027-01-02')]))
    save({ cardReviews: later })
    open('/review/docker')
    await choose()
    press('Start')
    expect(await screen.findByText('Practice: the review date stays the same.')).toBeInTheDocument()
    press('Show answer')
    expect(saved('cardReviews')).toEqual(later)
    expect(answers()).toEqual([])
  })
})
