import { readFileSync } from 'node:fs'
import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readCardsFile } from '@/cards/import'
import { renderApp } from '../../helpers/renderApp'

const read = (key) => JSON.parse(localStorage.getItem(key))
const botao = (name) => screen.getByRole('button', { name })
const cartao = (id, extra) => ({
  id,
  assunto: 'Inglês',
  tema: 'Verbos',
  pergunta: `Pergunta ${id}`,
  resposta: 'Resposta',
  ...extra,
})
const ARQUIVO = {
  cartoes: [
    cartao('a'),
    cartao('b'),
    cartao('c', { assunto: 'docker' }),
    cartao('d01', { assunto: 'docker' }),
    { id: 'z' },
  ],
  revisoes: { a: { passo: 2, proxima: '2099-01-05', ultima: '2026-12-29', vezes: 2, erros: 0 } },
}

async function choose(content, nome = 'cards.json') {
  const texto = typeof content === 'string' ? content : JSON.stringify(content)
  await userEvent.upload(screen.getByLabelText('Choose file'), new File([texto], nome, { type: 'application/json' }))
}

async function importBackup(content) {
  await choose(content)
  await userEvent.click(await screen.findByRole('button', { name: 'Import' }))
}

beforeEach(() => localStorage.clear())

describe('seus cartões', () => {
  it('mostra o que vai mudar antes de gravar, e Cancel não grava nada', async () => {
    renderApp('/cards')
    await choose(ARQUIVO)
    expect(await screen.findByText('3 new, 0 changed, 0 repeated.')).toBeInTheDocument()
    expect(screen.getByText('1 already comes with the app and stays as it is.')).toBeInTheDocument()
    expect(screen.getByText('1 was left out, with no question or no answer.')).toBeInTheDocument()
    expect(screen.getByText('It also has the review dates of 1 card.')).toBeInTheDocument()
    expect(localStorage.getItem('cartoes')).toBeNull()
    await userEvent.click(botao('Cancel'))
    expect(screen.queryByRole('button', { name: 'Import' })).toBeNull()
    expect(localStorage.getItem('cartoes')).toBeNull()
  })

  it('importar grava só os da pessoa, com o progresso, e repetir o arquivo não duplica', async () => {
    renderApp('/cards')
    await importBackup(ARQUIVO)
    expect(await screen.findByText('Cards imported.')).toBeInTheDocument()
    expect(read('cartoes').map(({ id }) => id)).toEqual(['a', 'b', 'c'])
    expect(read('revisoes').a.passo).toBe(2)
    await choose(ARQUIVO)
    expect(await screen.findByText('0 new, 0 changed, 3 repeated.')).toBeInTheDocument()
    await userEvent.click(botao('Import'))
    expect(read('cartoes')).toHaveLength(3)
  })

  it('o progresso mais recente do aparelho não é trocado', async () => {
    const current = { passo: 5, proxima: '2099-02-01', ultima: '2026-12-30', vezes: 9, erros: 0 }
    localStorage.setItem('revisoes', JSON.stringify({ a: current }))
    renderApp('/cards')
    await importBackup(ARQUIVO)
    await screen.findByText('Cards imported.')
    expect(read('revisoes').a).toEqual(current)
  })

  it('recusa um arquivo que não é de cartões ou grande demais', async () => {
    renderApp('/cards')
    await choose('{"tasks":[]}')
    expect(await screen.findByText('This file has no cards the app can read.')).toBeInTheDocument()
    await choose('x'.repeat(5 * 1024 * 1024 + 1))
    expect(await screen.findByText('The file is larger than 5 MB.')).toBeInTheDocument()
    expect(localStorage.getItem('cartoes')).toBeNull()
  })

  it('sem espaço, avisa e não muda nada', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const write = Storage.prototype.setItem
    const espiao = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (key, value) {
      if (key === 'cartoes') throw new Error('QuotaExceeded')
      write.call(this, key, value)
    })
    renderApp('/cards')
    await importBackup(ARQUIVO)
    expect(
      await screen.findByText('There is not enough space in this browser. Nothing was changed.'),
    ).toBeInTheDocument()
    expect(localStorage.getItem('revisoes')).toBeNull()
    espiao.mockRestore()
    console.error.mockRestore()
  })

  it('excluir um cartão ou um assunto pode ser desfeito', async () => {
    localStorage.setItem('cartoes', JSON.stringify([cartao('a'), cartao('b'), cartao('c', { assunto: 'docker' })]))
    renderApp('/cards')
    fireEvent.click(botao('Delete card: Pergunta a'))
    expect(read('cartoes').map(({ id }) => id)).toEqual(['b', 'c'])
    fireEvent.click(botao('Undo'))
    expect(read('cartoes').map(({ id }) => id)).toEqual(['a', 'b', 'c'])
    fireEvent.click(botao('Delete topic: Inglês'))
    expect(read('cartoes').map(({ id }) => id)).toEqual(['c'])
    expect(screen.queryByText('Pergunta a')).toBeNull()
    fireEvent.click(botao('Undo'))
    expect(screen.getByText('Pergunta a')).toBeInTheDocument()
  })

  it('no catálogo, o assunto conhecido junta os cartões e o novo ganha um bloco', async () => {
    localStorage.setItem(
      'cartoes',
      JSON.stringify([cartao('a'), cartao('c', { assunto: 'docker' }), cartao('d01', { assunto: 'docker' })]),
    )
    const { router } = renderApp('/review')
    const topicos = await screen.findByRole('list', { name: 'Topics' })
    expect(within(topicos).getByRole('link', { name: /^Docker76 cards/ })).toBeInTheDocument()
    await userEvent.click(within(topicos).getByRole('link', { name: /^Inglês1 card/ }))
    expect(screen.getByRole('heading', { level: 1, name: 'Inglês' })).toBeInTheDocument()
    await userEvent.click(botao('Start'))
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Pergunta a')
    await act(() => router.navigate('/review'))
    await userEvent.click(await screen.findByRole('link', { name: 'Your cards' }))
    expect(router.state.location.pathname).toBe('/cards')
  })

  it('a dica aparece no flashcard, e não na múltipla escolha, onde entregaria a resposta', async () => {
    const alternativas = [
      { texto: 'build', certa: true, motivo: 'm' },
      { texto: 'buy', certa: false, motivo: 'm' },
    ]
    localStorage.setItem(
      'cartoes',
      JSON.stringify([cartao('w', { pergunta: 'We _____ it.', dica: 'construir', alternativas })]),
    )
    renderApp('/review/Ingl%C3%AAs')
    await userEvent.click(await screen.findByRole('button', { name: 'Start' }))
    expect(screen.getByText('construir')).toBeInTheDocument()
    await userEvent.click(botao('End session'))
    await userEvent.click(screen.getByRole('radio', { name: 'Multiple choice' }))
    await userEvent.click(botao('Start'))
    expect(screen.queryByText('construir')).toBeNull()
  })

  it('o arquivo de exemplo é lido inteiro', () => {
    const cardsFile = readCardsFile(readFileSync('public/example-cards.json', 'utf8'))
    expect(cardsFile).toMatchObject({ incomplete: 0, withoutReason: 0 })
    expect(new Set(cardsFile.cartoes.map(({ tipo }) => tipo))).toEqual(new Set(['alternativas', 'aberta']))
  })
})
