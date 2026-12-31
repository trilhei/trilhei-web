import { describe, expect, it } from 'vitest'
import { compare, readCardsFile } from '@/cards/import'
import { mergeCards } from '@/cards/model'
import { FileError } from '@/lib/fileError'

const read = (value: unknown) => readCardsFile(JSON.stringify(value))
const options = [
  { text: 'Bridge', correct: true, reason: 'É a padrão.' },
  { text: 'Host', correct: false, reason: 'Precisa ser pedida.' },
]
const card = (extra?: object) => ({
  id: 'meu-1',
  topic: 'docker',
  theme: 'Networks',
  question: 'Qual é a rede padrão?',
  options,
  ...extra,
})

describe('lerArquivoDeCartoes, no formato do app', () => {
  it('lê os cartões e o progresso', () => {
    const record = { stage: 1, dueDate: '2027-01-01', lastDate: '2026-12-29', reviews: 1, misses: 0 }
    const cardsFile = read({ cards: [card()], cardReviews: { 'meu-1': record } })
    expect(cardsFile).toMatchObject({ incomplete: 0, withoutReason: 0, cardReviews: { 'meu-1': record } })
    expect(cardsFile.cards).toEqual([expect.objectContaining({ id: 'meu-1', topic: 'docker', type: 'options' })])
  })

  it.each([
    ['Docker', 'docker'],
    [' DOCKER ', 'docker'],
    ['Networks', 'redes'],
    ['Databases', 'banco'],
    ['Bancos de dados', 'banco'],
    [' bancos de DADOS ', 'banco'],
    ['banco', 'banco'],
    ['Segurança', 'seguranca'],
    ['inglês', 'Inglês'],
    ['all', 'All'],
  ])('o assunto "%s" vira "%s"', (topic, expected) => {
    expect(read({ cards: [card({ topic })] }).cards[0].topic).toBe(expected)
  })

  it('deixa de fora e conta o que não tem pergunta ou resposta', () => {
    const cardsFile = read({
      cards: [card(), card({ id: 'x', question: '' }), card({ id: 'y', options: [] }), null],
    })
    expect(cardsFile.cards).toHaveLength(1)
    expect(cardsFile.incomplete).toBe(3)
  })

  it('conta os cartões com alguma alternativa sem motivo', () => {
    const withoutReason = [options[0], { ...options[1], reason: '' }]
    expect(read({ cards: [card({ options: withoutReason }), card({ id: 'b' })] }).withoutReason).toBe(1)
  })

  it('sem id, cria um a partir do assunto e da pergunta, sempre o mesmo', () => {
    const [one] = read({ cards: [card({ id: undefined })] }).cards
    const [other] = read({ cards: [card({ id: undefined, theme: 'Redes' })] }).cards
    expect(one.id).toBe('docker: Qual é a rede padrão?')
    expect(other.id).toBe(one.id)
  })

  // Antes de o app ler os nomes em português, estes cartões entravam em um assunto da pessoa
  it('sem id e já importado com um assunto em português, o mesmo arquivo não repete nada', () => {
    const file = { cards: [card({ id: undefined, topic: 'bancos de dados' })] }
    const { cards } = read(file)
    const imported = [{ ...cards[0], id: 'Bancos de dados: Qual é a rede padrão?', topic: 'Bancos de dados' }]
    expect(compare({ currentItems: imported, newItems: cards, readyCards: [] })).toMatchObject({ newItems: 0 })
    const merged = mergeCards(imported, cards)
    expect(merged.map(({ id, topic }) => [id, topic])).toEqual([[imported[0].id, 'banco']])
    expect(compare({ currentItems: merged, newItems: read(file).cards, readyCards: [] })).toMatchObject({ same: 1 })
  })

  it('sem id e já importado com um assunto em inglês, o id continua o de antes', () => {
    expect(read({ cards: [card({ id: undefined, topic: 'Databases' })] }).cards[0].id).toBe(
      'banco: Qual é a rede padrão?',
    )
  })

  it('o id repetido no arquivo conta uma vez, e vale o último', () => {
    const { cards } = read({ cards: [card(), card({ question: 'Outra?' })] })
    expect(cards.map(({ question }) => question)).toEqual(['Outra?'])
  })

  it.each([
    ['que não é JSON', 'oi'],
    ['nulo', 'null'],
    ['de outra coisa', '{"tasks":[]}'],
    ['sem nenhum cartão', '{"cards":[]}'],
    ['só com cartões incompletos', '{"cards":[{"id":"a"}]}'],
  ])('recusa um arquivo %s', (_, text) => {
    expect(() => readCardsFile(text)).toThrow('This file has no cards the app can read.')
    expect(() => readCardsFile(text)).toThrow(FileError)
    expect(() => readCardsFile(text)).toThrow(expect.objectContaining({ code: 'no-cards' }))
  })
})

describe('lerArquivoDeCartoes, no formato da página de estudos', () => {
  const page = {
    nomes: { docker: 'Docker', ingles: 'Inglês' },
    docker: [
      {
        id: 'q1',
        t: 'Imagens',
        q: 'O que é?',
        o: ['Certa', 'E1', 'E2', 'E3'],
        e: 'Porque sim.',
        x: ['m1', 'm2', 'm3'],
      },
      { id: 'q2', t: 'Imagens', f: 'Explique.', b: 'Assim.' },
    ],
    ingles: [
      {
        id: 'i1',
        t: 'Verbos',
        w: 'build',
        p: 'construir',
        s: 'We build the image.',
        tr: 'Nós construímos a imagem.',
        m: ['buy', 'bring', 'break'],
        x: ['comprar', 'trazer', 'quebrar'],
        n: 'Passado: built.',
      },
    ],
    progresso: { q1: { lv: 2, due: '2027-01-05', n: 3, miss: 1, last: '2026-12-29' }, q2: { lv: 'x' } },
  }

  it('lê múltipla escolha, com a primeira alternativa como a certa', () => {
    const [q1] = read(page).cards
    expect(q1).toMatchObject({ id: 'q1', topic: 'docker', theme: 'Imagens', question: 'O que é?' })
    expect(q1.options).toEqual([
      { text: 'Certa', correct: true, reason: 'Porque sim.', statement: '' },
      { text: 'E1', correct: false, reason: 'm1', statement: '' },
      { text: 'E2', correct: false, reason: 'm2', statement: '' },
      { text: 'E3', correct: false, reason: 'm3', statement: '' },
    ])
  })

  it('lê pergunta aberta', () => {
    expect(read(page).cards[1]).toMatchObject({ type: 'open', question: 'Explique.', answer: 'Assim.' })
  })

  it('lê palavra com frase: a frase vem com a lacuna, e a tradução vira dica', () => {
    const word = read(page).cards[2]
    expect(word).toMatchObject({ topic: 'Inglês', question: 'We _____ the image.', hint: 'construir' })
    expect(word.options[0]).toEqual({
      text: 'build',
      correct: true,
      reason: 'build = construir. We build the image. Nós construímos a imagem. Passado: built.',
      statement: '',
    })
    expect(word.options[1]).toEqual({ text: 'buy', correct: false, reason: 'comprar', statement: '' })
  })

  it('converte o progresso e descarta o que está quebrado', () => {
    expect(read(page).cardReviews).toEqual({
      q1: { stage: 2, dueDate: '2027-01-05', lastDate: '2026-12-29', reviews: 3, misses: 1 },
    })
  })

  it('um cartão quebrado conta como incompleto, sem derrubar os outros', () => {
    const cardsFile = read({
      ...page,
      docker: [...page.docker, null, { id: 'z', q: 'Sem opções?' }, { id: 'w', w: 'only' }],
    })
    expect(cardsFile.cards).toHaveLength(3)
    expect(cardsFile.incomplete).toBe(3)
  })
})

describe('comparar e juntar', () => {
  const [a, b, c] = read({ cards: [card({ id: 'a' }), card({ id: 'b' }), card({ id: 'c' })] }).cards
  const readyCards = [{ ...c, question: 'A do app' }]

  it('separa novos, alterados, repetidos e os que já vêm no app', () => {
    const newItems = [a, { ...b, question: 'Mudou?' }, { ...a, id: 'n' }, c]
    expect(compare({ currentItems: [a, b], newItems, readyCards })).toEqual({
      newItems: 1,
      changed: 1,
      same: 1,
      inApp: 1,
    })
  })

  it('juntar duas vezes o mesmo arquivo não duplica, atualiza o texto e mantém a ordem', () => {
    const changedFiles = { ...a, question: 'Mudou?' }
    const oneTask = mergeCards([a, b], [changedFiles])
    expect(oneTask).toEqual([changedFiles, b])
    expect(mergeCards(oneTask, [changedFiles])).toEqual(oneTask)
  })
})
