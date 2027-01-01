import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ImportCards from '@/components/review/ImportCards'
import { en } from '@/language/en'
import { pt } from '@/language/pt'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { readSaved } from '../../helpers/readSaved'
import { render } from '../../helpers/render'
import { renderApp } from '../../helpers/renderApp'
import type { CardFormat } from '@/cards/model'
import type { ImportResult } from '@/cards/useOwnCards'
import type { Language } from '@/language/languages'

const TODAY = '2026-12-29'
const PORT = 'fill-docker-run-port'
const due = (stage = 1) => ({ stage, dueDate: TODAY, lastDate: '2026-12-20', reviews: 1, misses: 0 })
const card = {
  id: 'a',
  topic: 'banco',
  theme: 'Consultas',
  question: 'O que o índice acelera?',
  hint: 'pense na leitura',
  options: [
    { text: 'A busca', correct: true, reason: 'Ele evita ler tudo.', statement: 'O índice acelera a busca.' },
    { text: 'A gravação', correct: false, reason: '', statement: 'O índice acelera a gravação.' },
  ],
  source: { title: 'Manual do banco', url: 'https://example.com' },
}

const buttonOf = (name: string) => screen.getByRole('button', { name })
const press = (name: string) => fireEvent.click(buttonOf(name))
const result = () => screen.getByRole('status', { name: 'Resultado' })

const save = (data: object) =>
  Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value)))

async function openCard(format: CardFormat, language: Language = 'pt', timed = false) {
  save({ cards: [card], cardReviews: { a: due() }, reviewPreferences: { format, timed } })
  renderApp('/review/today', { language, alerts: fakeAlerts() })
  await screen.findByRole('heading', { level: 2 })
}

async function openExercise(stage: number, language: Language = 'pt') {
  save({ cardReviews: { [PORT]: due(stage) } })
  renderApp('/review/blanks', { language, alerts: fakeAlerts() })
  await screen.findByRole('heading', { level: 2 })
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date(2026, 11, 29, 9))
  localStorage.clear()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('sessão de cartões em português', () => {
  it('flashcards: do cartão ao fim da sessão', async () => {
    await openCard('flashcards')
    expect(screen.getByText('0 de 1 feito')).toBeInTheDocument()
    expect(screen.getByText('Consultas').parentElement).toHaveTextContent('Bancos de dados, Consultas')
    expect(buttonOf('Encerrar sessão')).toBeInTheDocument()
    press('Mostrar resposta')
    expect(screen.getByTestId('resposta')).toHaveTextContent('A buscaEle evita ler tudo.')
    expect(screen.queryByText('A gravação')).toBeNull()
    expect(screen.getByRole('combobox', { name: 'Nível do cartão' })).toHaveTextContent(
      'Sem nívelInicianteIntermediárioAvançado',
    )
    expect(screen.getByRole('link', { name: 'Fonte: Manual do banco' })).toBeInTheDocument()
    expect(buttonOf('Esqueci')).toBeInTheDocument()
    press('Eu sabia')
    expect(screen.getByRole('heading', { name: 'Sessão concluída' })).toBeInTheDocument()
    expect(screen.getByText('1 de 1 certo de primeira')).toBeInTheDocument()
    expect(screen.getByText('Nenhum erro desta vez.')).toBeInTheDocument()
    expect(buttonOf('Voltar às tarefas')).toBeInTheDocument()
    expect(buttonOf('Nova sessão')).toBeInTheDocument()
  })

  it('múltipla escolha: o erro mostra a sua resposta, e o cartão volta na lista para reler', async () => {
    await openCard('multiple-choice')
    press('A gravação')
    expect(result()).toHaveTextContent('Não é bem isso')
    const reasons = screen.getByRole('list', { name: 'Por quê' })
    expect(reasons).toHaveTextContent('CertaA buscaEle evita ler tudo.')
    expect(reasons).toHaveTextContent('ErradaA gravaçãoAinda sem explicaçãoSua resposta')
    press('Próximo')
    press('A busca')
    expect(result()).toHaveTextContent('Certo')
    press('Próximo')
    expect(screen.getByText('0 de 1 certo de primeira')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Vale a pena reler' })).toHaveTextContent('O que o índice acelera?')
  })

  // O sorteio fica fixo, para cada execução conferir as duas frases
  it.each([
    [0.1, 'Verdadeiro ou falso: o índice acelera a busca?', 'Certo. A afirmação é verdadeira'],
    [0.9, 'Verdadeiro ou falso: o índice acelera a gravação?', 'Não é bem isso. A afirmação é falsa'],
  ])('verdadeiro ou falso, com o sorteio em %f: "%s" mostra "%s"', async (drawn, statement, expected) => {
    vi.spyOn(Math, 'random').mockReturnValue(drawn)
    await openCard('true-false')
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(statement)
    expect(buttonOf('Falso')).toBeInTheDocument()
    press('Verdadeiro')
    expect(result()).toHaveTextContent(expected)
    expect(screen.queryAllByText('O que é verdade')).toHaveLength(drawn === 0.9 ? 1 : 0)
  })

  it('o tempo avisa quando está acabando e quando acabou', async () => {
    await openCard('flashcards', 'pt', true)
    // O relógio do cartão só começa depois de o React montar a tela, e a versão assíncrona espera por isso
    await act(() => vi.advanceTimersByTimeAsync(26_000))
    expect(screen.getByRole('status', { name: 'Tempo restante' })).toHaveTextContent('Faltam 5 segundos')
    await act(() => vi.advanceTimersByTimeAsync(4_000))
    expect(screen.getByText('O tempo acabou')).toBeInTheDocument()
  })

  it('avisa quando a resposta não foi salva', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await openCard('flashcards')
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceeded')
    })
    press('Mostrar resposta')
    press('Eu sabia')
    expect(screen.getByText(/^Sua última resposta não foi salva\./)).toBeInTheDocument()
    spy.mockRestore()
    vi.mocked(console.error).mockRestore()
  })
})

describe('exercício em português', () => {
  it('com peças: espaços, avisos e botões', async () => {
    await openExercise(1)
    expect(screen.getByText('Docker, Complete o que falta')).toBeInTheDocument()
    const line = screen.getByRole('group', { name: 'Linha para completar' })
    expect(within(line).getByText('Espaço 1 de 2, vazio')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Peças' })).toBeInTheDocument()
    expect(buttonOf('Limpar')).toBeInTheDocument()
    press('Conferir')
    expect(screen.getByRole('alert')).toHaveTextContent('Preencha primeiro todos os espaços')
    press('Mostrar resposta')
    expect(result()).toHaveTextContent('Resposta')
    expect(screen.getByRole('link', { name: /^Fonte: / })).toBeInTheDocument()
    expect(buttonOf('Próximo')).toBeInTheDocument()
    expect(buttonOf('Encerrar sessão')).toBeInTheDocument()
  })

  it('digitando: compara a resposta e pergunta se foi erro', async () => {
    await openExercise(2)
    const field = screen.getByRole('textbox', { name: 'Parte que falta' })
    press('Conferir')
    expect(screen.getByRole('alert')).toHaveTextContent('Escreva primeiro a parte que falta')
    fireEvent.change(field, { target: { value: '-p 8080:08' } })
    press('Conferir')
    expect(screen.getByText('Sua resposta').nextElementSibling).toHaveTextContent('-p 8080:08')
    expect(screen.getByText('Resposta').nextElementSibling).toHaveTextContent('-p 8080:80')
    expect(buttonOf('Errei')).toBeInTheDocument()
    press('Só digitei errado')
    expect(screen.getByText('1 de 1 certo de primeira')).toBeInTheDocument()
  })
})

// Quem lê a tela em voz alta troca de voz pelo `lang`
describe('WEB-06.5: com o app em inglês, o conteúdo de estudo continua em português e marcado', () => {
  const marked = (text: string | RegExp) => screen.getByText(text).closest('[lang="pt-BR"]')

  it('em uma sessão de cartões', async () => {
    await openCard('flashcards', 'en')
    expect(screen.getByText(/^Databases,/)).toBeInTheDocument()
    for (const text of ['Consultas', card.question, card.hint]) expect(marked(text)).not.toBeNull()
    press('Show answer')
    for (const text of ['A busca', 'Ele evita ler tudo.', 'Manual do banco']) expect(marked(text)).not.toBeNull()
    for (const text of ['Card level', 'I forgot']) expect(marked(text)).toBeNull()
    press('I forgot')
    press('Show answer')
    press('I knew it')
    expect(marked(card.question)).not.toBeNull()
    expect(marked('Worth reading again')).toBeNull()
  })

  it('em verdadeiro ou falso', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9)
    await openCard('true-false', 'en')
    expect(screen.getByRole('heading', { level: 2 })).toHaveAttribute('lang', 'pt-BR')
    press('True')
    const changed = screen.getByRole('strong')
    expect(changed).toHaveTextContent('busca')
    expect(changed.closest('[lang="pt-BR"]')).toHaveTextContent('O índice acelera a busca.')
    for (const text of ['What is true', 'No explanation yet']) expect(marked(text)).toBeNull()
  })

  it('em uma sessão de exercícios', async () => {
    await openExercise(1, 'en')
    expect(screen.getByText('Docker, Fill in the blank')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2 })).toHaveAttribute('lang', 'pt-BR')
    press('Show answer')
    expect(marked(/liga as portas/)).not.toBeNull()
    expect(marked('Next')).toBeNull()
  })
})

describe('seus cartões em português', () => {
  const file = (content: unknown) =>
    new File([typeof content === 'string' ? content : JSON.stringify(content)], 'cards.json')
  const choose = (content: unknown) => userEvent.upload(screen.getByLabelText('Escolher arquivo'), file(content))
  const open = {
    id: 'b',
    topic: 'Bancos de dados',
    question: 'Pergunta b',
    answer: 'Resposta',
  }

  beforeEach(() => vi.useRealTimers())

  it('importa em um assunto do app, com cada total em uma frase', async () => {
    renderApp('/cards', { language: 'pt' })
    expect(screen.getByRole('heading', { level: 1, name: 'Seus cartões' })).toBeInTheDocument()
    expect(screen.getByText(/^Importe um arquivo com os seus cartões\./)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Baixar um exemplo' })).toBeInTheDocument()
    await choose({ cards: [card, open, { ...open, id: 'd01' }, { id: 'z' }], cardReviews: { a: due() } })
    expect(await screen.findByText('2 novos, 0 alterados, 0 repetidos.')).toBeInTheDocument()
    expect(screen.getByText('1 já vem com o app e fica como está.')).toBeInTheDocument()
    expect(screen.getByText('1 ficou de fora, sem pergunta ou sem resposta.')).toBeInTheDocument()
    expect(screen.getByText('1 cartão com uma resposta sem explicação.')).toBeInTheDocument()
    expect(screen.getByText('O arquivo também traz as datas de revisão de 1 cartão.')).toBeInTheDocument()
    expect(buttonOf('Cancelar')).toBeInTheDocument()
    await userEvent.click(buttonOf('Importar'))
    expect(screen.getByText('Cartões importados.')).toBeInTheDocument()
    expect(readSaved('cards').map(({ topic }) => topic)).toEqual(['banco', 'banco'])
    expect(screen.getByRole('region', { name: 'Bancos de dados' })).toHaveTextContent('2 cartõesMostrar cartões')
  })

  // Antes de o app ler os nomes em português, o assunto escrito assim virava um assunto da pessoa
  it('um cartão antigo com o nome em português fica no assunto do app, e o que está gravado não muda', async () => {
    save({ cards: [card, open] })
    const { unmount } = renderApp('/cards', { language: 'pt' })
    expect(screen.getAllByRole('region', { name: 'Bancos de dados' })).toHaveLength(1)
    expect(screen.getByRole('region', { name: 'Bancos de dados' })).toHaveTextContent('2 cartões')
    unmount()
    renderApp('/review', { language: 'pt' })
    expect(await screen.findAllByRole('link', { name: /^Bancos de dados/ })).toHaveLength(1)
    expect(readSaved('cards').map(({ topic }) => topic)).toEqual(['banco', 'Bancos de dados'])
  })

  it('um assunto antigo que a pessoa escondeu continua escondido', async () => {
    save({ cards: [open], cardReviews: { b: due() }, reviewPreferences: { hidden: ['Bancos de dados'] } })
    renderApp('/review', { language: 'pt' })
    const link = await screen.findByRole('link', { name: /^Bancos de dados/ })
    expect(link).toHaveTextContent('30 cartões')
    expect(buttonOf('Mostrar Bancos de dados')).toBeInTheDocument()
  })

  it('o endereço com o nome antigo abre o assunto do app', async () => {
    save({ cards: [open] })
    renderApp('/review/Bancos%20de%20dados', { language: 'pt' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Bancos de dados' })).toBeInTheDocument()
  })

  it('apaga um cartão ou um assunto e deixa desfazer', () => {
    const saved = () => readSaved('cards').map(({ id, topic }) => [id, topic])
    const both = [
      ['a', 'banco'],
      ['b', 'Bancos de dados'],
    ]
    save({ cards: [card, open] })
    renderApp('/cards', { language: 'pt', alerts: fakeAlerts() })
    fireEvent.click(screen.getByLabelText('Apagar cartão: Pergunta b'))
    expect(screen.getByText('Cartão apagado')).toBeInTheDocument()
    expect(saved()).toEqual([['a', 'banco']])
    press('Desfazer')
    expect(saved()).toEqual(both)
    fireEvent.click(screen.getByLabelText('Apagar assunto: Bancos de dados'))
    expect(screen.getByText('Assunto apagado')).toBeInTheDocument()
    expect(saved()).toEqual([])
    press('Desfazer')
    expect(saved()).toEqual(both)
  })

  function renderImport(language: Language, options: { ready?: () => Promise<never[]>; saved?: ImportResult } = {}) {
    const { ready = async () => [], saved = 'saved' } = options
    render(
      <MemoryRouter>
        <ImportCards readCards={() => []} loadReadyCards={ready} onImport={() => saved} />
      </MemoryRouter>,
      { language },
    )
  }

  it('diz por que recusou o arquivo', async () => {
    renderImport('pt')
    await choose('{"tasks":[]}')
    expect(await screen.findByText('Este arquivo não tem cartões que o app consiga ler.')).toBeInTheDocument()
    await choose('x'.repeat(5 * 1024 * 1024 + 1))
    expect(await screen.findByText('O arquivo tem mais de 5 MB.')).toBeInTheDocument()
  })

  it.each([
    ['en', en],
    ['pt', pt],
  ] as const)('em %s, avisa que os cartões do app não carregaram', async (language, texts) => {
    renderImport(language, { ready: () => Promise.reject(new Error('offline')) })
    await userEvent.upload(screen.getByLabelText(texts.sessions.chooseFile), file({ cards: [open] }))
    expect(await screen.findByText(texts.sessions.importErrors['app-cards-failed'])).toBeInTheDocument()
  })

  it('um arquivo que o navegador não consegue ler ganha uma frase no idioma da tela', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    renderImport('pt')
    const broken = file({ cards: [open] })
    broken.text = () => Promise.reject(new DOMException('gone', 'NotReadableError'))
    await userEvent.upload(screen.getByLabelText('Escolher arquivo'), broken)
    expect(await screen.findByText('Este arquivo não tem cartões que o app consiga ler.')).toBeInTheDocument()
    expect(console.error).toHaveBeenCalledOnce()
    vi.mocked(console.error).mockRestore()
  })

  it.each([
    ['dates-not-saved', 'Cartões importados, mas faltou espaço para as datas de revisão.'],
    ['nothing-saved', 'Não há espaço suficiente neste navegador. Nada mudou.'],
  ] as const)('%s vira uma frase em português', async (saved, sentence) => {
    renderImport('pt', { saved })
    await choose({ cards: [open] })
    await userEvent.click(await screen.findByRole('button', { name: 'Importar' }))
    expect(screen.getByText(sentence)).toBeInTheDocument()
  })
})

describe('singular e plural', () => {
  it('em português, só 1 usa o singular', () => {
    const texts = pt.sessions
    expect(texts.progress(0, 10)).toBe('0 de 10 feitos')
    expect(texts.rightFirstTime(3, 5)).toBe('3 de 5 certos de primeira')
    expect(texts.fillFirst(1)).toBe('Preencha primeiro o espaço')
    expect(texts.fileTotal({ newItems: 1, changed: 1, same: 1 })).toBe('1 novo, 1 alterado, 1 repetido.')
    expect(texts.alreadyInApp(2)).toBe('2 já vêm com o app e ficam como estão.')
    expect(texts.leftOut(2)).toBe('2 ficaram de fora, sem pergunta ou sem resposta.')
    expect(texts.withoutReason(2)).toBe('2 cartões com uma resposta sem explicação.')
  })

  it('em inglês, as frases que nenhuma outra tela de teste mostra', () => {
    const texts = en.sessions
    expect(texts.fillFirst(1)).toBe('Fill the space first')
    expect(texts.alreadyInApp(2)).toBe('2 already come with the app and stay as they are.')
    expect(texts.leftOut(2)).toBe('2 were left out, with no question or no answer.')
    expect(texts.withoutReason(1)).toBe('1 card with an answer that has no explanation.')
    expect(texts.importResults['dates-not-saved']).toBe('Cards imported, but there was no space for the review dates.')
    expect(texts.importErrors['app-cards-failed']).toBe('Could not load the cards of the app. Try again.')
  })
})
