import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../helpers/renderApp'

const TODAY = '2026-12-29'
const record = (extra?: object) => ({
  stage: 1,
  dueDate: TODAY,
  lastDate: '2026-12-26',
  reviews: 4,
  misses: 1,
  ...extra,
})
const pessoal = (id: string, theme: string, topic = 'Culinaria') => ({
  id,
  topic,
  theme,
  question: `Pergunta ${id}`,
  answer: 'R',
})
const save = (data: object) =>
  Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value)))
const rows = () => within(screen.getByRole('list', { name: 'Your progress' })).getAllByRole('listitem')

async function abrir(path: string) {
  const app = renderApp(path)
  await screen.findByRole('button', { name: 'Start' })
  return app
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date(2026, 11, 29, 9, 0))
  localStorage.clear()
  save({
    cards: [pessoal('a', 'Massas'), pessoal('b', 'Molhos'), pessoal('c', 'Molhos'), pessoal('d', 'Doces')],
    cardReviews: { a: record(), b: record({ misses: 2 }), c: record({ stage: 4, dueDate: '2027-01-28', misses: 2 }) },
  })
})
afterEach(() => vi.useRealTimers())

describe('progresso por tema', () => {
  it('com a mesma quantidade vencida, sugere o tema de menor acerto e mostra os números', async () => {
    await abrir('/review/Culinaria')
    expect(screen.getByText('Your progress').closest('details')).not.toHaveAttribute('open')
    const [primeira, monday, terceira] = rows()
    expect(primeira).toHaveTextContent('Molhos')
    expect(primeira).toHaveTextContent('Review first')
    expect(primeira).toHaveTextContent('1 for today, next Jan 28, 2027, 50% right')
    expect(primeira).toHaveTextContent('1 learning, 1 mastered')
    expect(monday).toHaveTextContent('Massas1 for today, 75% right1 learning')
    expect(monday).not.toHaveTextContent('Review first')
    expect(terceira).toHaveTextContent('Doces1 new')
  })

  it('tocar em um tema o escolhe para a sessão', async () => {
    await abrir('/review/Culinaria')
    fireEvent.click(within(rows()[0]).getByRole('button', { name: 'Molhos' }))
    expect(screen.getByRole('radio', { name: 'Molhos' })).toBeChecked()
    expect(screen.getByText('2 cards, 1 to review today')).toBeInTheDocument()
  })

  it('em All topics, mostra uma linha por assunto já começado, que leva até ele', async () => {
    const { router } = await abrir('/review/all')
    expect(rows()).toHaveLength(1)
    fireEvent.click(within(rows()[0]).getByRole('link', { name: 'Culinaria' }))
    expect(router.state.location.pathname).toBe('/review/Culinaria')
  })

  it('antes da primeira resposta, nada aparece', async () => {
    await abrir('/review/redes')
    expect(screen.queryByText('Your progress')).toBeNull()
  })
})
