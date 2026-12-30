import { beforeAll, describe, expect, it } from 'vitest'
import { TOPICS, loadReadyCards } from '@/cards/catalog'
import introductions from '@/cards/introduction.json'
import { LEVELS } from '@/cards/model'
import type { Card } from '@/cards/model'

let cards: Card[]
beforeAll(async () => {
  cards = await loadReadyCards()
})

const problemas = (falha: (card: Card) => boolean) => cards.filter(falha).map(({ id }) => id)

describe('cartões prontos', () => {
  it('são 665, sem id repetido, e todo assunto da lista tem cartões', () => {
    expect(cards).toHaveLength(665)
    expect(new Set(cards.map(({ id }) => id)).size).toBe(665)
    expect([...new Set(cards.map(({ topic }) => topic))].sort()).toEqual(TOPICS.map(({ id }) => id).sort())
  })

  it.each(['redes', 'engenharia', 'nuvem', 'banco', 'estruturas', 'sistemas', 'seguranca', 'matematica'])(
    '%s tem 10 cartões em cada nível',
    (id) => {
      const ofTopic = cards.filter(({ topic }) => topic === id)
      expect(LEVELS.map((level) => ofTopic.filter((c) => c.level === level).length)).toEqual([10, 10, 10])
    },
  )

  it.each(['engenharia', 'nuvem', 'banco', 'estruturas', 'sistemas', 'seguranca', 'matematica'])(
    'em %s, o tamanho da alternativa certa não entrega a resposta',
    (id) => {
      const size = ({ text }: { text: string }) => text.length
      const entrega = ({ options }: Card) =>
        size(options.find(({ correct }) => correct)!) >
        3 + Math.max(...options.filter(({ correct }: { correct: boolean }) => !correct).map(size))
      expect(cards.filter((c) => c.topic === id && entrega(c)).length).toBeLessThanOrEqual(3)
    },
  )

  it('Docker cobre Networks e Compose, com 10 cartões cada e os três níveis', () => {
    for (const theme of ['Networks', 'Compose']) {
      const ofTheme = cards.filter((c) => c.topic === 'docker' && c.theme === theme)
      expect(LEVELS.map((level) => ofTheme.filter((c) => c.level === level).length)).toEqual([4, 3, 3])
    }
  })

  it('CARTAO-08: Logic and math tem cinco temas, com dois cartões de cada nível', () => {
    const ofTopic = cards.filter(({ topic }) => topic === 'matematica')
    const porTema = Object.groupBy(ofTopic, ({ theme }) => theme)
    expect(Object.keys(porTema).sort()).toEqual([
      'Conjuntos e relações',
      'Contagem e probabilidade',
      'Grafos',
      'Lógica',
      'Recursão e indução',
    ])
    for (const ofTheme of Object.values(porTema)) {
      expect(LEVELS.map((level) => ofTheme!.filter((c) => c.level === level).length)).toEqual([2, 2, 2])
    }
  })

  it('CARTAO-08: nenhum cartão de Logic and math depende de um símbolo da lógica ou dos conjuntos', () => {
    expect(problemas((c: Card) => c.topic === 'matematica' && /[¬∧∨→⇒⇔∀∃∈∉∪∩⊂⊆∅]/u.test(JSON.stringify(c)))).toEqual([])
  })

  it('todo assunto e todo tema têm uma explicação breve, e nenhuma sobra', () => {
    const themes = Object.fromEntries(
      TOPICS.map(({ id }) => [id, [...new Set(cards.filter((c) => c.topic === id).map(({ theme }) => theme))].sort()]),
    )
    const explicados = Object.fromEntries(
      Object.entries(introductions).map(([id, item]) => [id, Object.keys(item.themes).sort()]),
    )
    expect(explicados).toEqual(themes)
    const textos = Object.values(introductions).flatMap((item) => [item.text, ...Object.values(item.themes)])
    expect(textos.filter((text) => text.length < 40 || text.length > 200)).toEqual([])
  })

  it('todos têm nível, tema e fonte https', () => {
    expect(
      problemas(
        (c: Card) => !LEVELS.includes(c.level!) || c.theme === 'Geral' || !c.source?.url.startsWith('https://'),
      ),
    ).toEqual([])
  })

  it('os que têm alternativas trazem quatro, diferentes, com uma certa e todas com motivo', () => {
    const comAlternativas = cards.filter(({ type }) => type === 'options')
    expect(comAlternativas).toHaveLength(469)
    const falha = ({ type, options }: Card) =>
      type === 'options' &&
      (options.length !== 4 ||
        new Set(options.map(({ text }: { text: string }) => text)).size !== 4 ||
        options.filter(({ correct }: { correct: boolean }) => correct).length !== 1 ||
        options.some(({ text, reason }) => text === '' || reason === ''))
    expect(problemas(falha)).toEqual([])
  })

  describe('afirmações de verdadeiro ou falso', () => {
    const escritas = ({ options }: Card) => options.filter(({ statement }) => statement !== '')
    const afirmacoes = () =>
      cards.flatMap((card) =>
        escritas(card).map(({ correct, statement }: { statement: string; correct: boolean }) => ({
          id: card.id,
          correct,
          statement,
        })),
      )

    it('todo cartão com alternativas traz uma verdadeira e uma falsa', () => {
      const falha = (c: Card) =>
        c.type === 'options' &&
        escritas(c)
          .map(({ correct }: { correct: boolean }) => correct)
          .sort()
          .join() !== 'false,true'
      expect(problemas(falha)).toEqual([])
    })

    it('cada uma é uma frase completa, curta e sem repetição', () => {
      const incompleta = ({ statement }: { statement: string }) =>
        !/^["`\p{Lu}].{20,}\.$/u.test(statement) || statement.length > 130
      expect(afirmacoes().filter(incompleta)).toEqual([])
      expect(new Set(afirmacoes().map(({ statement }) => statement)).size).toBe(938)
    })

    it('o tamanho da frase não entrega a resposta', () => {
      const medium = (correct: boolean) => {
        const doTipo = afirmacoes().filter((a) => a.correct === correct)
        return doTipo.reduce((total, { statement }) => total + statement.length, 0) / doTipo.length
      }
      expect(Math.abs(medium(true) - medium(false))).toBeLessThan(8)
    })
  })

  it('nenhum depende de outro material nem traz e-mail', () => {
    expect(problemas((c: Card) => /cap[ií]tulo|experimento|apostila|[\w.]+@\w+\.\w+/i.test(JSON.stringify(c)))).toEqual(
      [],
    )
  })
})
