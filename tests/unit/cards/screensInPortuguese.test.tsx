import { fireEvent, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_PREFERENCES } from '@/cards/model'
import CardsLoading from '@/components/review/CardsLoading'
import DueRows from '@/components/review/DueRows'
import { render } from '../../helpers/render'
import { renderApp } from '../../helpers/renderApp'
import { readSaved } from '../../helpers/readSaved'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import type { Language } from '@/language/languages'

const TODAY = '2026-12-29'
const record = (extra?: object) => ({
  stage: 1,
  dueDate: TODAY,
  lastDate: '2026-12-26',
  reviews: 4,
  misses: 1,
  ...extra,
})
const ownCard = (id: string, theme: string, extra?: object) => ({
  id,
  topic: 'Culinária',
  theme,
  question: `Pergunta ${id}`,
  answer: 'R',
  ...extra,
})
const save = (data: object) =>
  Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value)))
const savePreference = (extra: object) => save({ reviewPreferences: { ...DEFAULT_PREFERENCES, ...extra } })

const buttonOf = (name: string) => screen.getByRole('button', { name })
const option = (name: string) => screen.getByRole('radio', { name })
const group = (name: string) => screen.getByRole('group', { name })
const link = (name: string | RegExp) => screen.findByRole('link', { name })

async function open(path: string, ready: () => Promise<unknown>) {
  const app = renderApp(path, { language: 'pt', alerts: fakeAlerts() })
  await ready()
  return app
}
const openCatalog = () => open('/review', () => link(/^Todos os assuntos/))
const openTopic = (topic: string) => open(`/review/${topic}`, () => screen.findByRole('button', { name: 'Começar' }))
const openPath = () =>
  open('/review/path/concorrencia', () => screen.findByRole('list', { name: 'Assuntos desta trilha' }))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 29, 9))
  localStorage.clear()
})
afterEach(() => vi.useRealTimers())

describe('catálogo em português', () => {
  it('mostra os assuntos, a trilha e o que vence hoje', async () => {
    save({ cardReviews: { 'redes-roteador-olha': record() } })
    await openCatalog()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Revisar cartões')
    expect(await link(/^Todos os assuntos/)).toHaveTextContent('665 cartões1 para revisar')
    expect(await link(/^Concorrência na prática/)).toHaveTextContent('Uma trilha com 6 assuntos')
    const [networks] = within(screen.getByRole('list', { name: 'Assuntos' })).getAllByRole('link')
    expect(networks).toHaveTextContent('Redes30 cartões1 para revisar')
    expect(await link('Seus cartões')).toBeInTheDocument()
  })

  it('esconde um assunto e o mostra de novo', async () => {
    await openTopic('banco')
    fireEvent.click(buttonOf('Esconder este assunto'))
    fireEvent.click(await screen.findByText('Assuntos escondidos'))
    const show = buttonOf('Mostrar Bancos de dados')
    expect(show).toHaveTextContent('Mostrar')
    fireEvent.click(show)
    expect(await link(/^Bancos de dados/)).toBeInTheDocument()
  })
})

describe('escolhas da sessão em português', () => {
  it('mostra cada escolha e o nível da pessoa', async () => {
    await openTopic('redes')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Redes')
    expect(group('Nível')).toHaveTextContent('Para vocêInicianteIntermediárioAvançadoSeu nível em Redes: Iniciante')
    expect(group('Formato')).toHaveTextContent('FlashcardsMúltipla escolhaVerdadeiro ou falso')
    for (const name of ['10 cartões', 'Todos os cartões']) expect(option(name)).toBeInTheDocument()
    expect(group('Cartões')).toHaveTextContent('102030Todos')
    expect(group('Limite de tempo')).toHaveTextContent('DesligadoLigado')
    expect(within(group('Tema')).getByRole('radio', { name: 'Todos os temas' })).toBeChecked()
    fireEvent.click(option('Ligado'))
    expect(group('Limite de tempo')).toHaveTextContent('30 segundos por cartão')
  })

  it('em todos os assuntos, explica de onde vem o nível', async () => {
    await openTopic('all')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Todos os assuntos')
    expect(group('Nível')).toHaveTextContent('Segue suas respostas anteriores em cada assunto.')
  })

  it('explica o que falta completar', async () => {
    await openTopic('git')
    fireEvent.click(option('Complete o que falta'))
    expect(screen.getByText('Complete a parte que falta em um comando.')).toBeInTheDocument()
  })

  it('conta os cartões da sessão e os que ficam de fora, um ou mais', async () => {
    const statement = { question: 'Q', type: 'choice' }
    const options = [
      { text: 'a', correct: true, reason: 'r' },
      { text: 'b', correct: false, reason: 'r' },
    ]
    const mixed = (open: number, withoutStatement: number) => [
      ownCard('v', 'Massas', { ...statement, options: options.map((item) => ({ ...item, statement: item.text })) }),
      ...Array.from({ length: open }, (_, i) => ownCard(`o${i}`, 'Massas')),
      ...Array.from({ length: withoutStatement }, (_, i) => ownCard(`s${i}`, 'Massas', { ...statement, options })),
    ]
    savePreference({ format: 'true-false' })
    save({ cards: mixed(1, 1), cardReviews: { v: record() } })
    const { unmount } = await openTopic('Culinária')
    expect(screen.getByText('1 cartão, 1 para revisar hoje')).toBeInTheDocument()
    expect(screen.getByText('1 pergunta aberta só funciona como flashcard.')).toBeInTheDocument()
    expect(screen.getByText('1 cartão não tem versão de verdadeiro ou falso.')).toBeInTheDocument()
    unmount()
    save({ cards: mixed(2, 3) })
    await openTopic('Culinária')
    expect(screen.getByText('2 perguntas abertas só funcionam como flashcard.')).toBeInTheDocument()
    expect(screen.getByText('3 cartões não têm versão de verdadeiro ou falso.')).toBeInTheDocument()
  })

  it('sem cartões no nível escolhido, diz isso', async () => {
    save({ cards: [ownCard('a', 'Massas', { level: 'beginner' })] })
    savePreference({ level: 'advanced' })
    await openTopic('Culinária')
    expect(screen.getByText('Nenhum cartão aqui ainda')).toBeInTheDocument()
  })

  it('mostra a base que falta para um tema', async () => {
    await open('/review/python?concept=py-tarefas', () => screen.findByText(/^Tem como base:/))
    const basis = await link('Concorrência')
    expect(basis.closest('p')).toHaveTextContent('Tem como base: Concorrência')
    expect(basis).toHaveAttribute('lang', 'pt-BR')
  })
})

describe('progresso em português', () => {
  it('escreve os números, a data e o singular de cada tema', async () => {
    const themes = ['Molhos', 'Massas', 'Doces', 'Sopas']
    save({
      cards: themes.flatMap((theme) => [ownCard(`${theme}1`, theme), ownCard(`${theme}2`, theme)]),
      cardReviews: {
        Molhos1: record({ misses: 2 }),
        Molhos2: record({ stage: 4, dueDate: '2027-01-28', misses: 2 }),
        Massas1: record({ stage: 2, dueDate: '2026-12-30' }),
        Doces1: record({ stage: 3, dueDate: '2026-12-30' }),
        Doces2: record({ stage: 3, dueDate: '2026-12-30' }),
      },
    })
    await openTopic('Culinária')
    const rows = within(screen.getByRole('list', { name: 'Seu progresso' })).getAllByRole('listitem')
    expect(rows.map((row) => row.textContent)).toEqual([
      'MolhosRevise primeiro1 para hoje, próxima em 28 de jan de 2027, 50% de acerto1 aprendendo, 1 dominado',
      'Massaspróxima em 30 de dez, 75% de acerto1 novo, 1 ficando firme',
      'Docespróxima em 30 de dez, 75% de acerto2 ficando firmes',
      'Sopas2 novos',
    ])
  })
})

describe('trilha em português', () => {
  it('lista os conceitos com o assunto, a sugestão e a situação', async () => {
    save({ cardReviews: { 'so-processo-thread': record() } })
    await openPath()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Concorrência na prática')
    expect(screen.getByText('Siga a ordem ou abra qualquer assunto.')).toBeInTheDocument()
    const items = screen.getAllByRole('listitem').map((item) => item.textContent)
    expect(items[0]).toMatch(/^1Processos e threadsSistemas operacionaisSugerido a seguir/)
    expect(items[4]).toBe('5TransaçõesBancos de dados')
  })

  it('seguir a trilha dá à meta o nome em português', async () => {
    const { router } = await openPath()
    fireEvent.click(buttonOf('Seguir esta trilha'))
    const form = within(screen.getByRole('form', { name: 'Seguir esta trilha' }))
    const topics = within(form.getByRole('group', { name: 'Assuntos' })).getAllByRole('checkbox')
    topics.forEach((topic) => fireEvent.click(topic))
    fireEvent.click(form.getByRole('button', { name: 'Salvar' }))
    expect(form.getByRole('alert')).toHaveTextContent('Escolha pelo menos um assunto.')
    expect(form.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument()
    fireEvent.click(topics[0])
    fireEvent.click(form.getByRole('button', { name: 'Salvar' }))
    expect(readSaved('goals')).toMatchObject([{ name: 'Concorrência na prática', pathId: 'concorrencia' }])
    expect(router.state.location.pathname).toBe(`/goals/${readSaved('goals')[0].id}`)
  })

  it('com a meta aberta, oferece abri-la', async () => {
    const goal = { id: 'm', name: 'T', pathId: 'concorrencia', modules: [{ id: 'x', name: '', steps: [] }] }
    save({ goals: [goal] })
    await openPath()
    expect(buttonOf('Abrir meta')).toBeInTheDocument()
  })
})

describe('revisão do dia em português', () => {
  it('a sessão de cartões e a de lacunas têm o próprio título', async () => {
    save({ cards: [ownCard('a', 'Massas')], cardReviews: { a: record() } })
    const { unmount } = await open('/review/today', () =>
      screen.findByRole('heading', { level: 1, name: 'Revisão de hoje' }),
    )
    unmount()
    await open('/review/blanks', () => screen.findByRole('heading', { level: 1, name: 'Lacunas de hoje' }))
  })

  it.each<[Language, number, string[]]>([
    ['pt', 1, ['Revisar 1 cartão', 'Completar 1 lacuna']],
    ['pt', 3, ['Revisar 3 cartões', 'Completar 3 lacunas']],
    ['en', 1, ['Review 1 card', 'Fill in 1 blank']],
    ['en', 3, ['Review 3 cards', 'Fill in 3 blanks']],
  ])('em %s, as linhas de Today contam %i', (language, total, names) => {
    render(
      <MemoryRouter>
        <DueRows cards={total} blanks={total} />
      </MemoryRouter>,
      { language },
    )
    expect(screen.getAllByRole('link').map((row) => row.textContent)).toEqual(names)
  })
})

describe('CardsLoading', () => {
  it.each([
    ['en', undefined, 'Loading cards', 'Could not load the cards.', 'Try again'],
    ['en', 'exercises', 'Loading exercises', 'Could not load the exercises.', 'Try again'],
    ['pt', 'cards', 'Carregando cartões', 'Os cartões não carregaram.', 'Tentar de novo'],
    ['pt', 'exercises', 'Carregando exercícios', 'Os exercícios não carregaram.', 'Tentar de novo'],
  ] as const)('em %s, com %s, escolhe a frase inteira', (language, what, loading, failure, retry) => {
    const onRetry = vi.fn()
    const { rerender } = render(<CardsLoading failed={false} onRetry={onRetry} what={what} />, { language })
    expect(screen.getByText(loading)).toBeInTheDocument()
    rerender(<CardsLoading failed onRetry={onRetry} what={what} />)
    expect(screen.getByRole('alert')).toHaveTextContent(failure)
    fireEvent.click(buttonOf(retry))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})
