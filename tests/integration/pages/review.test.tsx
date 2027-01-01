import { like } from '../../helpers/like'
import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/AppProviders'
import { loadReadyCards } from '@/cards/catalog'
import { DEFAULT_PREFERENCES } from '@/cards/model'
import { questionAbout } from '@/cards/question'
import { localDay } from '@/lib/dates'
import ReviewPage from '@/pages/ReviewPage'
import { renderApp } from '../../helpers/renderApp'
import { readSaved } from '../../helpers/readSaved'
import type { Card, CardOption, ReviewPreferences } from '@/cards/model'
import type { ComponentProps } from 'react'
import { render } from '../../helpers/render'

let cards: Card[]
beforeAll(async () => {
  cards = await loadReadyCards()
})
beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

const buttonOf = (name: string) => screen.getByRole('button', { name })
const option = (name: string) => screen.getByRole('radio', { name })
const savePreference = (extra?: object) =>
  localStorage.setItem('reviewPreferences', JSON.stringify({ ...DEFAULT_PREFERENCES, ...extra }))
const question = () => screen.getByRole('heading', { level: 2 })
const withoutBackticks = (text: string) => text.replaceAll('`', '')
// O título é lido uma vez só: buscá-lo na tela a cada cartão deixava os testes no limite do tempo
function cardOnScreen() {
  const title = question().textContent
  const sameText = (text: string) => withoutBackticks(text) === title
  return cards.find(
    (c) => sameText(c.question) || c.options.some(({ statement }) => sameText(questionAbout(statement))),
  )!
}
const rightOptionOf = (card: Card) => card.options.find(({ correct }) => correct)!

const renderPage = (load: ComponentProps<typeof ReviewPage>['load'], path = '/review/all') =>
  render(
    <AppProviders>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/review/:topic?" element={<ReviewPage load={load} />} />
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )

async function openCatalog() {
  const app = renderApp('/review')
  await screen.findByRole('link', { name: /^All topics/ })
  return app
}

async function open(topic = 'all') {
  const app = renderApp(`/review/${topic}`)
  await screen.findByRole('button', { name: 'Start' })
  return app
}

async function begin({ topic, ...preferences }: { topic?: string } & Partial<ReviewPreferences>) {
  savePreference(preferences)
  const app = await open(topic)
  await userEvent.click(buttonOf('Start'))
  return app
}

describe('início da revisão', () => {
  it('o catálogo mostra um bloco por assunto, com a quantidade e o que vence hoje', async () => {
    const record = { stage: 1, dueDate: localDay(Date.now()), lastDate: '2020-01-01', reviews: 1, misses: 0 }
    localStorage.setItem('cardReviews', JSON.stringify({ 'redes-roteador-olha': record }))
    await openCatalog()
    const blocks = within(screen.getByRole('list', { name: 'Topics' })).getAllByRole('link')
    expect(blocks).toHaveLength(19)
    expect(blocks[0]).toHaveTextContent('Networks30 cards1 to review')
    expect(blocks[1]).toHaveTextContent('Web, HTML and CSS24 cards')
    expect(blocks[1]).not.toHaveTextContent('to review')
    expect(screen.getByRole('link', { name: /^All topics/ })).toHaveTextContent('665 cards1 to review')
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull()
  })

  it('tocar em um bloco abre as escolhas do assunto, e Back volta ao catálogo', async () => {
    const { router } = await openCatalog()
    await userEvent.click(screen.getByRole('link', { name: /^Networks/ }))
    expect(router.state.location.pathname).toBe('/review/redes')
    expect(screen.getByRole('heading', { level: 1, name: 'Networks' })).toBeInTheDocument()
    for (const name of ['For you', 'Flashcards', '10 cards', 'Off']) expect(option(name)).toBeChecked()
    expect(screen.getByText('30 cards')).toBeInTheDocument()
    await userEvent.click(buttonOf('Back'))
    expect(router.state.location.pathname).toBe('/review')
  })

  it('"All topics" junta tudo e não pede tema', async () => {
    await open()
    expect(screen.getByText('665 cards')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Theme' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Hide this topic' })).toBeNull()
  })

  it.each([
    ['que não existe', 'cobol', []],
    ['escondido', 'git', ['git']],
  ])('o endereço de um assunto %s volta ao catálogo', async (_, topic, hidden) => {
    savePreference({ hidden })
    const { router } = renderApp(`/review/${topic}`)
    await screen.findByRole('link', { name: /^All topics/ })
    expect(router.state.location.pathname).toBe('/review')
  })

  it('voltar no meio da sessão e abrir outro assunto não traz a sessão antiga', async () => {
    const { router } = await begin({ topic: 'redes' })
    await userEvent.click(buttonOf('Back'))
    await userEvent.click(screen.getByRole('link', { name: /^Git/ }))
    expect(router.state.location.pathname).toBe('/review/git')
    expect(buttonOf('Start')).toBeInTheDocument()
  })

  it('mostra todos os temas do assunto à vista, com a quantidade de cada um', async () => {
    await open('redes')
    const themes = within(screen.getByRole('group', { name: 'Theme' }))
    expect(themes.getAllByRole('radio').map((el) => el.closest('label')!.textContent)).toEqual([
      'All themes30',
      'Camadas4',
      'IP e sub-redes7',
      'TCP e UDP6',
      'DNS5',
      'HTTP e HTTPS8',
    ])
    expect(option('All themes')).toBeChecked()
  })

  it('explica em poucas palavras o assunto e o tema escolhido', async () => {
    await open('docker')
    expect(screen.getByText(/^Empacota a aplicação/)).toHaveAttribute('lang', 'pt-BR')
    expect(screen.queryByText(/^Descreve vários containers/)).toBeNull()
    await userEvent.click(option('Compose'))
    expect(screen.getByText(/^Descreve vários containers/)).toHaveAttribute('lang', 'pt-BR')
    await userEvent.click(option('All themes'))
    expect(screen.queryByText(/^Descreve vários containers/)).toBeNull()
  })

  it('trocar tema e nível atualiza a contagem', async () => {
    await open('redes')
    await userEvent.click(option('Advanced'))
    expect(screen.getByText('10 cards')).toBeInTheDocument()
    await userEvent.click(option('For you'))
    await userEvent.click(option('DNS'))
    const total = cards.filter((c) => c.topic === 'redes' && c.theme === 'DNS').length
    expect(screen.getByText(`${total} cards`)).toBeInTheDocument()
  })

  it('"For you" começa pelo básico e avança quando a pessoa está firme', async () => {
    const { unmount } = await open('redes')
    expect(screen.getByText('Your level in Networks: Beginner')).toBeInTheDocument()
    await userEvent.click(buttonOf('Start'))
    expect(cardOnScreen().level).toBe('beginner')
    unmount()

    const record = { stage: 2, dueDate: '2099-01-01', lastDate: '2026-01-01', reviews: 2, misses: 0 }
    const beginnerCards = cards.filter((c) => c.topic === 'redes' && c.level === 'beginner')
    localStorage.setItem('cardReviews', JSON.stringify(Object.fromEntries(beginnerCards.map(({ id }) => [id, record]))))
    await open('redes')
    expect(screen.getByText('Your level in Networks: Intermediate')).toBeInTheDocument()
    await userEvent.click(buttonOf('Start'))
    expect(cardOnScreen().level).toBe('intermediate')
  })

  it('explica "For you" em todos os assuntos, e some com a frase em um nível fixo', async () => {
    await open()
    expect(screen.getByText('Follows your past answers in each topic.')).toBeInTheDocument()
    await userEvent.click(option('Beginner'))
    expect(screen.queryByText('Follows your past answers in each topic.')).toBeNull()
  })

  it('usa o singular e diz quantos vencem hoje', async () => {
    const today = localDay(Date.now())
    const record = { stage: 1, dueDate: today, lastDate: '2020-01-01', reviews: 1, misses: 0 }
    localStorage.setItem('cardReviews', JSON.stringify({ 'fs01-07': record }))
    savePreference({ level: 'advanced' })
    await open('web')
    await userEvent.click(option('JavaScript assíncrono'))
    expect(screen.getByText('1 card, 1 to review today')).toBeInTheDocument()
  })

  it('diz quantas perguntas abertas ficam fora do formato', async () => {
    await open('git')
    await userEvent.click(option('Multiple choice'))
    expect(screen.getByText('22 cards')).toBeInTheDocument()
    expect(screen.getByText('2 open questions only work as flashcards.')).toBeInTheDocument()
  })

  it('um cartão sem afirmações fica fora só de True or false, e o app diz quantos', async () => {
    const [one, other] = cards.filter(({ topic }) => topic === 'redes')
    const withoutStatements = { ...other, options: other.options.map((a) => ({ ...a, statement: '' })) }
    const { unmount } = renderPage(async () => [one, withoutStatements])
    await userEvent.click(await screen.findByRole('radio', { name: 'True or false' }))
    expect(screen.getByText('1 card')).toBeInTheDocument()
    expect(screen.getByText('1 card has no true or false version.')).toBeInTheDocument()
    await userEvent.click(option('Multiple choice'))
    expect(screen.getByText('2 cards')).toBeInTheDocument()
    expect(screen.queryByText(/no true or false version/)).toBeNull()
    unmount()

    savePreference({ format: 'true-false' })
    renderPage(async () => [withoutStatements])
    await screen.findByRole('button', { name: 'Start' })
    expect(option('True or false')).toBeDisabled()
    expect(option('Multiple choice')).toBeEnabled()
    expect(option('Flashcards')).toBeChecked()
  })

  it('quando só há perguntas abertas, oferece só Flashcards', async () => {
    const openItems = [{ ...cards.find((c) => c.type === 'open'), topic: 'git', theme: 'Dia a dia' }]
    savePreference({ format: 'multiple-choice' })
    renderPage(like(async () => openItems))
    await screen.findByRole('button', { name: 'Start' })
    expect(option('Flashcards')).toBeChecked()
    expect(option('Multiple choice')).toBeDisabled()
    expect(option('True or false')).toBeDisabled()
    expect(buttonOf('Start')).toBeEnabled()
  })

  it('sem cartões na escolha, diz isso e desliga o Start', async () => {
    await open('ia')
    await userEvent.click(option('Advanced'))
    expect(screen.getByText('No cards here yet')).toBeInTheDocument()
    expect(buttonOf('Start')).toBeDisabled()
  })

  it('lembra das escolhas em qualquer assunto', async () => {
    const { unmount } = await open('git')
    await userEvent.click(option('Beginner'))
    await userEvent.click(option('True or false'))
    await userEvent.click(option('All cards'))
    await userEvent.click(option('On'))
    unmount()
    await open('redes')
    for (const name of ['Beginner', 'True or false', 'All cards', 'On']) expect(option(name)).toBeChecked()
  })

  it('esconde um assunto do catálogo e o mostra de novo', async () => {
    const { router } = await open('docker')
    await userEvent.click(buttonOf('Hide this topic'))
    expect(router.state.location.pathname).toBe('/review')
    expect(screen.queryByRole('link', { name: /^Docker/ })).toBeNull()
    expect(screen.getByRole('link', { name: /^All topics/ })).toHaveTextContent('590 cards')
    await userEvent.click(screen.getByText('Hidden topics'))
    await userEvent.click(buttonOf('Show Docker'))
    expect(screen.getByRole('link', { name: /^Docker/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^All topics/ })).toHaveTextContent('665 cards')
  })

  it('se os cartões não carregam, avisa e permite tentar de novo', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('rede')).mockResolvedValue(cards)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    renderPage(load)
    expect(await screen.findByText('Could not load the cards.')).toBeInTheDocument()
    await userEvent.click(buttonOf('Try again'))
    expect(await screen.findByRole('button', { name: 'Start' })).toBeEnabled()
  })
})

describe('tema pelo endereço', () => {
  const BY_PATH = 'banco?concept=bd-transacoes&path=concorrencia'

  it('abre com o tema do conceito marcado, e a sessão traz só os cartões dele', async () => {
    await open('banco?concept=bd-transacoes')
    expect(option('Transações')).toBeChecked()
    expect(screen.getByText('6 cards')).toBeInTheDocument()
    await userEvent.click(buttonOf('Start'))
    expect(screen.getByText('0 of 6 done')).toBeInTheDocument()
    expect(cardOnScreen().theme).toBe('Transações')
  })

  it.each([
    ['da trilha', BY_PATH, '/review/path/concorrencia'],
    ['de Review', 'banco?concept=bd-transacoes', '/review'],
    ['de uma trilha que não existe', 'banco?concept=bd-transacoes&path=outra', '/review'],
  ])('quem veio %s volta para lá', async (_, address, destination) => {
    const { router } = await open(address)
    await userEvent.click(buttonOf('Back'))
    expect(router.state.location.pathname).toBe(destination)
  })

  it.each([
    ['não existe', 'banco?concept=nada'],
    ['é de outro assunto', 'banco?concept=so-memoria'],
    ['vem com todos os assuntos', 'all?concept=so-memoria'],
  ])('um conceito que %s é ignorado', async (_, address) => {
    await open(address)
    expect(screen.queryByRole<HTMLInputElement>('radio', { name: 'All themes' })?.checked ?? true).toBe(true)
    expect(screen.getByText(address.startsWith('all') ? '665 cards' : '30 cards')).toBeInTheDocument()
  })

  it('pela trilha, um assunto escondido abre para estudar e continua escondido', async () => {
    savePreference({ hidden: ['banco'] })
    await open(BY_PATH)
    expect(screen.queryByRole('button', { name: 'Hide this topic' })).toBeNull()
    await userEvent.click(option('Multiple choice'))
    await userEvent.click(buttonOf('Start'))
    expect(cardOnScreen().theme).toBe('Transações')
    expect(readSaved('reviewPreferences')).toMatchObject({ hidden: ['banco'], format: 'multiple-choice' })
  })

  it('sem a trilha, o conceito de um assunto escondido volta ao catálogo', async () => {
    savePreference({ hidden: ['banco'] })
    const { router } = renderApp('/review/banco?concept=bd-transacoes')
    await screen.findByRole('link', { name: /^All topics/ })
    expect(router.state.location.pathname).toBe('/review')
  })
})

describe('base que ajuda', () => {
  const CONCURRENCY = 'sistemas?concept=so-concorrencia'
  const row = () => screen.queryByText(/^Builds on:/)
  const base = (name: string) => screen.getByRole('link', { name })
  const makeSolid = (theme: string) => {
    const record = { stage: 1, dueDate: '2099-01-01', lastDate: '2026-12-30', reviews: 1, misses: 0 }
    localStorage.setItem(
      'cardReviews',
      JSON.stringify(Object.fromEntries(cards.filter((c) => c.theme === theme).map(({ id }) => [id, record]))),
    )
  }
  async function finish(rightOnes: number) {
    await userEvent.click(buttonOf('Start'))
    for (let i = 0; screen.queryByText('Session complete') === null; i += 1) {
      expect(row()).toBeNull()
      await userEvent.click(buttonOf('Show answer'))
      await userEvent.click(buttonOf(i < rightOnes || i >= 6 ? 'I knew it' : 'I forgot'))
    }
    expect(screen.getByText(`${rightOnes} of 6 right the first time`)).toBeInTheDocument()
  }

  it('mostra a base não firme do tema escolhido, sem desligar o Start', async () => {
    await open('sistemas')
    expect(row()).toBeNull()
    await userEvent.click(option('Concorrência'))
    expect(row()).toHaveTextContent('Builds on: Processos e threads')
    expect(within(row()!).getByText('Processos e threads')).toHaveAttribute('lang', 'pt-BR')
    expect(buttonOf('Start')).toBeEnabled()
    await userEvent.click(option('Processos e threads'))
    expect(row()).toBeNull()
  })

  it('some quando a base fica firme, e não aparece em um tema fora das trilhas', async () => {
    makeSolid('Processos e threads')
    const { unmount } = await open(CONCURRENCY)
    expect(row()).toBeNull()
    unmount()
    await open('redes')
    await userEvent.click(option('DNS'))
    expect(row()).toBeNull()
  })

  it('tocar na base marca o tema dela, também depois de trocar o tema à mão', async () => {
    const { router } = await open(CONCURRENCY)
    for (let turn = 0; turn < 2; turn += 1) {
      await userEvent.click(base('Processos e threads'))
      expect(option('Processos e threads')).toBeChecked()
      await userEvent.click(option('Concorrência'))
    }
    await userEvent.click(buttonOf('Back'))
    expect(router.state.location.pathname).toBe('/review')
  })

  it('dentro da trilha, a base de outro assunto mantém o Back para a trilha', async () => {
    const { router } = await open('banco?concept=bd-transacoes&path=concorrencia')
    await userEvent.click(base('Concorrência'))
    expect(router.state.location.pathname).toBe('/review/sistemas')
    expect(option('Concorrência')).toBeChecked()
    await userEvent.click(buttonOf('Back'))
    expect(router.state.location.pathname).toBe('/review/path/concorrencia')
  })

  it('a base de um assunto escondido abre, e ele continua escondido', async () => {
    savePreference({ hidden: ['sistemas'] })
    await open('banco?concept=bd-transacoes')
    await userEvent.click(base('Concorrência'))
    expect(option('Concorrência')).toBeChecked()
    expect(readSaved('reviewPreferences').hidden).toEqual(['sistemas'])
  })

  it('no fim, com menos da metade certa de primeira, a linha aparece e abre a base', async () => {
    await open(CONCURRENCY)
    await finish(2)
    expect(row()).toHaveTextContent('Builds on: Processos e threads')
    await userEvent.click(base('Processos e threads'))
    expect(option('Processos e threads')).toBeChecked()
    expect(buttonOf('Start')).toBeEnabled()
  })

  it('no fim, com metade certa ou com a base firme, a linha não aparece', async () => {
    const { unmount } = await open(CONCURRENCY)
    await finish(3)
    expect(row()).toBeNull()
    unmount()
    makeSolid('Processos e threads')
    await open(CONCURRENCY)
    await finish(0)
    expect(row()).toBeNull()
  })

  it('em "All themes", nem uma sessão toda errada mostra a linha no fim', async () => {
    await begin({ topic: 'sistemas', count: 10 })
    for (let i = 0; screen.queryByText('Session complete') === null; i += 1) {
      expect(row()).toBeNull()
      await userEvent.click(buttonOf('Show answer'))
      await userEvent.click(buttonOf(i < 10 ? 'I forgot' : 'I knew it'))
    }
    expect(row()).toBeNull()
  })
})

describe('responder', () => {
  const reasonTexts = () => screen.getByRole('list', { name: 'Why' })

  function checkReasons(card: Card) {
    for (const { text, reason } of card.options) {
      expect(reasonTexts()).toHaveTextContent(withoutBackticks(text))
      expect(reasonTexts()).toHaveTextContent(withoutBackticks(reason))
    }
    expect(within(reasonTexts()).getAllByText('Right')).toHaveLength(1)
    expect(within(reasonTexts()).getAllByText('Wrong')).toHaveLength(3)
  }

  function showsOnly(card: Card, shown: CardOption[]) {
    expect(screen.queryByRole('list', { name: 'Why' })).toBeNull()
    for (const { text, reason } of card.options.filter((o) => !shown.includes(o))) {
      for (const absent of [reason, text]) expect(withText(absent)).toEqual([])
    }
  }

  // Um texto com código fica dividido em vários elementos, e a busca comum não o encontra
  const withText = (text: string) =>
    screen.queryAllByText((_, element) => element?.textContent === withoutBackticks(text))

  async function beginTrueOrFalse(trueOne: boolean, cardId = 'redes-cookie') {
    const card = cards.find(({ id }) => id === cardId)!
    savePreference({ format: 'true-false' })
    vi.spyOn(Math, 'random').mockReturnValue(trueOne ? 0 : 0.99)
    renderPage(async () => [card])
    await userEvent.click(await screen.findByRole('button', { name: 'Start' }))
    return card
  }

  it.each([[true], [false]])('múltipla escolha mostra o motivo de todas (acerto: %s)', async (answerRight) => {
    await begin({ topic: 'redes', format: 'multiple-choice' })
    const card = cardOnScreen()
    const target = card!.options.find(({ correct }) => correct === answerRight)
    expect(screen.queryByRole('list', { name: 'Why' })).toBeNull()
    await userEvent.click(buttonOf(withoutBackticks(target!.text)))
    expect(screen.getByRole('status', { name: 'Result' })).toHaveTextContent(answerRight ? 'Correct' : 'Not quite')
    checkReasons(card!)
    expect(screen.getByText('Your answer')).toBeInTheDocument()
    expect(buttonOf('Next')).toHaveFocus()
    expect(readSaved('cardReviews')[card!.id]).toMatchObject({
      stage: answerRight ? 1 : 0,
      misses: answerRight ? 0 : 1,
    })
  })

  it.each([
    [true, true],
    [true, false],
    [false, true],
    [false, false],
  ])(
    'verdadeiro ou falso explica só a frase, sem a múltipla escolha (frase: %s, acerto: %s)',
    async (trueOne, answerRight) => {
      const card = await beginTrueOrFalse(trueOne)
      const shown = card.options.find((o) => o.statement !== '' && o.correct === trueOne)!
      // A frase inteira é a pergunta a responder, e continua na tela depois da resposta
      const title = trueOne
        ? 'Verdadeiro ou falso: um site costuma saber que você já entrou por um cookie enviado a cada pedido?'
        : 'Verdadeiro ou falso: o login em um site dura enquanto a conexão TCP fica aberta?'
      expect(question().textContent).toBe(title)
      // Antes da resposta aparece só a pergunta sobre a frase, sem a pergunta do cartão e sem alternativa solta
      expect(screen.queryByText(withoutBackticks(card.question))).toBeNull()
      for (const { text } of card.options) expect(screen.queryByText(withoutBackticks(text))).toBeNull()
      await userEvent.click(buttonOf(trueOne === answerRight ? 'True' : 'False'))
      expect(screen.getByRole('status', { name: 'Result' })).toHaveTextContent(answerRight ? 'Correct' : 'Not quite')
      expect(screen.getByRole('status', { name: 'Result' })).toHaveTextContent(`The answer is ${trueOne}`)
      expect(question().textContent).toBe(title)
      expect(screen.getByText(withoutBackticks(shown.reason))).toBeInTheDocument()
      expect(screen.queryByText(withoutBackticks(card.question))).toBeNull()
      showsOnly(card, [shown])
      // A versão correta só aparece quando a frase é falsa
      expect(screen.queryAllByText('What is true')).toHaveLength(trueOne ? 0 : 1)
      expect(screen.queryAllByText(withoutBackticks(rightOptionOf(card).statement))).toHaveLength(trueOne ? 0 : 1)
    },
  )

  it.each([
    ['fs02-q4', ['0']],
    ['redes-cookie', []],
  ])('em %s, "What is true" destaca só o que mudou quando as frases são quase iguais', async (id, highlights) => {
    const card = await beginTrueOrFalse(false, id)
    const highlighted = () => screen.queryAllByRole('strong').map(({ textContent }) => textContent)
    expect(highlighted()).toEqual([])
    await userEvent.click(buttonOf('False'))
    const trueOne = screen.getByText('What is true').nextElementSibling
    expect(trueOne?.textContent).toBe(withoutBackticks(rightOptionOf(card).statement))
    expect(highlighted()).toEqual(highlights)
  })

  it.each([
    [
      'com alternativas',
      () => cards.find(({ id }) => id === 'redes-cookie')!,
      'O navegador envia um cookie a cada pedidoO servidor cria o cookie no login e o reconhece nos pedidos seguintes.',
    ],
    ['aberto', () => cards.find(({ type }) => type === 'open')!, null],
  ])('no fim dos flashcards, um cartão %s mostra de novo a resposta', async (_, find, expected) => {
    const card = find()
    savePreference({ format: 'flashcards' })
    renderPage(async () => [card])
    await userEvent.click(await screen.findByRole('button', { name: 'Start' }))
    for (const answer of ['Show answer', 'I forgot', 'Show answer', 'I knew it'])
      await userEvent.click(buttonOf(answer))
    const list = screen.getByRole('list', { name: 'Worth reading again' })
    expect(list.textContent).toBe(`${withoutBackticks(card.question)}${expected ?? withoutBackticks(card.answer)}`)
  })

  it('no fim do verdadeiro ou falso, o que foi errado aparece na versão certa da frase, sem a múltipla escolha', async () => {
    const card = await beginTrueOrFalse(false)
    for (const answer of ['True', 'Next', 'False', 'Next']) await userEvent.click(buttonOf(answer))
    const { text, statement, reason } = rightOptionOf(card)
    const list = screen.getByRole('list', { name: 'Worth reading again' })
    expect(list).toHaveTextContent(`${withoutBackticks(statement)}${withoutBackticks(reason)}`)
    expect(list).not.toHaveTextContent(withoutBackticks(card.question))
    expect(screen.queryByText(withoutBackticks(text))).toBeNull()
  })

  it('flashcard esconde a resposta até a pessoa pedir, e segue depois de "I knew it"', async () => {
    await begin({ topic: 'redes' })
    const card = cardOnScreen()
    expect(screen.queryByText(withoutBackticks(rightOptionOf(card!).reason))).toBeNull()
    expect(screen.queryByRole('button', { name: 'I knew it' })).toBeNull()
    await userEvent.click(buttonOf('Show answer'))
    const right = rightOptionOf(card)
    expect(screen.getByTestId('resposta')).toHaveTextContent(
      `${withoutBackticks(right.text)}${withoutBackticks(right.reason)}`,
    )
    showsOnly(card, [right])
    expect(readSaved('cardReviews')).toBeNull()
    await userEvent.click(buttonOf('I knew it'))
    expect(readSaved('cardReviews')[card!.id].stage).toBe(1)
    expect(screen.getByText('1 of 10 done')).toBeInTheDocument()
    expect(question()).toHaveFocus()
  })

  it('a pergunta aberta mostra a resposta escrita', async () => {
    savePreference({})
    const openCard = cards.find((c) => c.type === 'open')!
    renderPage(async () => [openCard])
    await userEvent.click(await screen.findByRole('button', { name: 'Start' }))
    await userEvent.click(buttonOf('Show answer'))
    expect(screen.getByTestId('resposta')).toHaveTextContent(withoutBackticks(openCard!.answer))
    expect(screen.getByRole('link', { name: /^Source/ })).toHaveAttribute('href', openCard!.source!.url)
  })

  it('o errado volta no fim, e o encerramento mostra os acertos de primeira', async () => {
    const two = cards.filter((c) => c.topic === 'redes').slice(0, 2)
    savePreference({ format: 'multiple-choice' })
    renderPage(async () => two)
    await userEvent.click(await screen.findByRole('button', { name: 'Start' }))
    const wrong = cardOnScreen()
    await userEvent.click(buttonOf(withoutBackticks(wrong!.options.find(({ correct }) => !correct)!.text)))
    await userEvent.click(buttonOf('Next'))
    for (let i = 0; i < 2; i++) {
      await userEvent.click(buttonOf(withoutBackticks(rightOptionOf(cardOnScreen()!).text)))
      await userEvent.click(buttonOf('Next'))
    }
    expect(screen.getByRole('heading', { name: 'Session complete' })).toHaveFocus()
    expect(screen.getByText('1 of 2 right the first time')).toBeInTheDocument()
    const list = screen.getByRole('list', { name: 'Worth reading again' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(1)
    expect(list).toHaveTextContent(withoutBackticks(wrong!.question))
    const { text, reason } = rightOptionOf(wrong!)
    expect(list).toHaveTextContent(`${withoutBackticks(text)}${withoutBackticks(reason)}`)
    expect(readSaved('cardReviews')[wrong!.id]).toMatchObject({ stage: 0, reviews: 1, misses: 1 })
    await userEvent.click(buttonOf('New session'))
    expect(buttonOf('Start')).toBeInTheDocument()
    expect(screen.getByText('2 cards')).toBeInTheDocument()
  })

  it('cartão de treino diz que é treino e não muda a data', async () => {
    const card = cards.find((c) => c.topic === 'redes')!
    const record = { stage: 3, dueDate: '2099-01-01', lastDate: '2026-01-01', reviews: 4, misses: 0 }
    localStorage.setItem('cardReviews', JSON.stringify({ [card!.id]: record }))
    renderPage(async () => [card])
    await userEvent.click(await screen.findByRole('button', { name: 'Start' }))
    expect(screen.getByText('Practice: the review date stays the same.')).toBeInTheDocument()
    await userEvent.click(buttonOf('Show answer'))
    await userEvent.click(buttonOf('I forgot'))
    expect(readSaved('cardReviews')).toEqual({ [card!.id]: record })
  })

  it('o nível pode ser trocado depois da resposta', async () => {
    await begin({ topic: 'redes', level: 'beginner' })
    const { id } = cardOnScreen()
    expect(screen.queryByLabelText('Card level')).toBeNull()
    await userEvent.click(buttonOf('Show answer'))
    expect(screen.getByLabelText('Card level')).toHaveDisplayValue('Beginner')
    await userEvent.selectOptions(screen.getByLabelText('Card level'), 'Advanced')
    expect(readSaved('reviewPreferences').levels).toEqual({ [id]: 'advanced' })
  })

  it('SAIR-01.1 e 4: "End session" fica no cabeçalho, e só durante a sessão', async () => {
    const exits = () => screen.queryAllByRole('button', { name: 'End session' })
    savePreference({ count: 10 })
    await open('redes')
    expect(exits()).toHaveLength(0)
    await userEvent.click(buttonOf('Start'))
    expect(exits()).toHaveLength(1)
    expect(within(screen.getByRole('banner')).getByRole('button', { name: 'End session' })).toBeInTheDocument()
    for (let i = 0; i < 10; i++) {
      await userEvent.click(buttonOf('Show answer'))
      await userEvent.click(buttonOf('I knew it'))
    }
    expect(screen.getByText('Session complete')).toBeInTheDocument()
    expect(exits()).toHaveLength(0)
  })

  it('SAIR-01.3: encerrar no meio mantém as respostas dadas', async () => {
    await begin({ topic: 'redes' })
    const { id } = cardOnScreen()
    await userEvent.click(buttonOf('Show answer'))
    await userEvent.click(buttonOf('I knew it'))
    await userEvent.click(buttonOf('End session'))
    expect(buttonOf('Start')).toBeInTheDocument()
    expect(Object.keys(readSaved('cardReviews'))).toEqual([id])
  })

  it('cada resposta usa o dia em que foi dada', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      vi.setSystemTime(new Date(2026, 11, 29, 23, 59))
      await begin({ topic: 'redes' })
      const first = cardOnScreen().id
      await userEvent.click(buttonOf('Show answer'))
      await userEvent.click(buttonOf('I knew it'))
      act(() => vi.setSystemTime(new Date(2026, 11, 30, 0, 1)))
      const second = cardOnScreen().id
      await userEvent.click(buttonOf('Show answer'))
      await userEvent.click(buttonOf('I knew it'))
      expect([readSaved('cardReviews')[first].lastDate, readSaved('cardReviews')[second].lastDate]).toEqual([
        '2026-12-29',
        '2026-12-30',
      ])
    } finally {
      vi.useRealTimers()
    }
  })

  it('se a resposta não couber no navegador, avisa', async () => {
    await begin({ topic: 'redes' })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceeded')
    })
    await userEvent.click(buttonOf('Show answer'))
    await userEvent.click(buttonOf('I knew it'))
    expect(screen.getByRole('alert')).toHaveTextContent('Your last answer was not saved')
  })

  it('começa sem mudar nenhuma tarefa', async () => {
    localStorage.setItem('tasks', JSON.stringify([{ id: 't', title: 'Minha' }]))
    await begin({ topic: 'redes' })
    await userEvent.click(buttonOf('Show answer'))
    await userEvent.click(buttonOf('I knew it'))
    expect(readSaved('tasks').map(({ title }) => title)).toEqual(['Minha'])
  })
})
