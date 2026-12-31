import { readFileSync } from 'node:fs'
import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readCardsFile } from '@/cards/import'
import { renderApp } from '../../helpers/renderApp'
import { readSaved } from '../../helpers/readSaved'

const buttonOf = (name: string) => screen.getByRole('button', { name })
const card = (id: string, extra?: object) => ({
  id,
  topic: 'Inglês',
  theme: 'Verbos',
  question: `Pergunta ${id}`,
  answer: 'Resposta',
  ...extra,
})
const SAMPLE_FILE = {
  cards: [card('a'), card('b'), card('c', { topic: 'docker' }), card('d01', { topic: 'docker' }), { id: 'z' }],
  cardReviews: { a: { stage: 2, dueDate: '2099-01-05', lastDate: '2026-12-29', reviews: 2, misses: 0 } },
}

async function choose(content: unknown, name = 'cards.json') {
  const text = typeof content === 'string' ? content : JSON.stringify(content)
  await userEvent.upload(screen.getByLabelText('Choose file'), new File([text], name, { type: 'application/json' }))
}

async function importBackup(content: unknown) {
  await choose(content)
  await userEvent.click(await screen.findByRole('button', { name: 'Import' }))
}

beforeEach(() => localStorage.clear())

describe('seus cartões', () => {
  it('mostra o que vai mudar antes de gravar, e Cancel não grava nada', async () => {
    renderApp('/cards')
    await choose(SAMPLE_FILE)
    expect(await screen.findByText('3 new, 0 changed, 0 repeated.')).toBeInTheDocument()
    expect(screen.getByText('1 already comes with the app and stays as it is.')).toBeInTheDocument()
    expect(screen.getByText('1 was left out, with no question or no answer.')).toBeInTheDocument()
    expect(screen.getByText('It also has the review dates of 1 card.')).toBeInTheDocument()
    expect(localStorage.getItem('cards')).toBeNull()
    await userEvent.click(buttonOf('Cancel'))
    expect(screen.queryByRole('button', { name: 'Import' })).toBeNull()
    expect(localStorage.getItem('cards')).toBeNull()
  })

  it('importar grava só os da pessoa, com o progresso, e repetir o arquivo não duplica', async () => {
    renderApp('/cards')
    await importBackup(SAMPLE_FILE)
    expect(await screen.findByText('Cards imported.')).toBeInTheDocument()
    expect(readSaved('cards').map(({ id }) => id)).toEqual(['a', 'b', 'c'])
    expect(readSaved('cardReviews').a.stage).toBe(2)
    await choose(SAMPLE_FILE)
    expect(await screen.findByText('0 new, 0 changed, 3 repeated.')).toBeInTheDocument()
    await userEvent.click(buttonOf('Import'))
    expect(readSaved('cards')).toHaveLength(3)
  })

  it('o progresso mais recente do aparelho não é trocado', async () => {
    const current = { stage: 5, dueDate: '2099-02-01', lastDate: '2026-12-30', reviews: 9, misses: 0 }
    localStorage.setItem('cardReviews', JSON.stringify({ a: current }))
    renderApp('/cards')
    await importBackup(SAMPLE_FILE)
    await screen.findByText('Cards imported.')
    expect(readSaved('cardReviews').a).toEqual(current)
  })

  it('recusa um arquivo que não é de cartões ou grande demais', async () => {
    renderApp('/cards')
    await choose('{"tasks":[]}')
    expect(await screen.findByText('This file has no cards the app can read.')).toBeInTheDocument()
    await choose('x'.repeat(5 * 1024 * 1024 + 1))
    expect(await screen.findByText('The file is larger than 5 MB.')).toBeInTheDocument()
    expect(localStorage.getItem('cards')).toBeNull()
  })

  it('sem espaço, avisa e não muda nada', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const write = Storage.prototype.setItem
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key: string,
      value: string,
    ) {
      if (key === 'cards') throw new Error('QuotaExceeded')
      write.call(this, key, value)
    })
    renderApp('/cards')
    await importBackup(SAMPLE_FILE)
    expect(
      await screen.findByText('There is not enough space in this browser. Nothing was changed.'),
    ).toBeInTheDocument()
    expect(localStorage.getItem('cardReviews')).toBeNull()
    spy.mockRestore()
    vi.mocked(console.error).mockRestore()
  })

  it('excluir um cartão ou um assunto pode ser desfeito', async () => {
    localStorage.setItem('cards', JSON.stringify([card('a'), card('b'), card('c', { topic: 'docker' })]))
    renderApp('/cards')
    fireEvent.click(buttonOf('Delete card: Pergunta a'))
    expect(readSaved('cards').map(({ id }) => id)).toEqual(['b', 'c'])
    fireEvent.click(buttonOf('Undo'))
    expect(readSaved('cards').map(({ id }) => id)).toEqual(['a', 'b', 'c'])
    fireEvent.click(buttonOf('Delete topic: Inglês'))
    expect(readSaved('cards').map(({ id }) => id)).toEqual(['c'])
    expect(screen.queryByText('Pergunta a')).toBeNull()
    fireEvent.click(buttonOf('Undo'))
    expect(screen.getByText('Pergunta a')).toBeInTheDocument()
  })

  it('no catálogo, o assunto conhecido junta os cartões e o novo ganha um bloco', async () => {
    localStorage.setItem(
      'cards',
      JSON.stringify([card('a'), card('c', { topic: 'docker' }), card('d01', { topic: 'docker' })]),
    )
    const { router } = renderApp('/review')
    const topicBoxes = await screen.findByRole('list', { name: 'Topics' })
    expect(within(topicBoxes).getByRole('link', { name: /^Docker76 cards/ })).toBeInTheDocument()
    await userEvent.click(within(topicBoxes).getByRole('link', { name: /^Inglês1 card/ }))
    expect(screen.getByRole('heading', { level: 1, name: 'Inglês' })).toBeInTheDocument()
    await userEvent.click(buttonOf('Start'))
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Pergunta a')
    await act(() => router.navigate('/review'))
    await userEvent.click(await screen.findByRole('link', { name: 'Your cards' }))
    expect(router.state.location.pathname).toBe('/cards')
  })

  it('a dica aparece no flashcard, e não na múltipla escolha, onde entregaria a resposta', async () => {
    const options = [
      { text: 'build', correct: true, reason: 'm' },
      { text: 'buy', correct: false, reason: 'm' },
    ]
    localStorage.setItem('cards', JSON.stringify([card('w', { question: 'We _____ it.', hint: 'construir', options })]))
    renderApp('/review/Ingl%C3%AAs')
    await userEvent.click(await screen.findByRole('button', { name: 'Start' }))
    expect(screen.getByText('construir')).toBeInTheDocument()
    await userEvent.click(buttonOf('End session'))
    await userEvent.click(screen.getByRole('radio', { name: 'Multiple choice' }))
    await userEvent.click(buttonOf('Start'))
    expect(screen.queryByText('construir')).toBeNull()
  })

  it('o arquivo de exemplo é lido inteiro', () => {
    const cardsFile = readCardsFile(readFileSync('public/example-cards.json', 'utf8'))
    expect(cardsFile).toMatchObject({ incomplete: 0, withoutReason: 0 })
    expect(new Set(cardsFile.cards.map(({ type }) => type))).toEqual(new Set(['options', 'open']))
  })
})
