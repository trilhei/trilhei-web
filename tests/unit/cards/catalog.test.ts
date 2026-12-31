import { describe, expect, it } from 'vitest'
import { TOPICS, topicName } from '@/cards/catalog'
import { en } from '@/language/en'
import { pt } from '@/language/pt'

describe('nomes dos assuntos', () => {
  it('WEB-06: o nome sai no idioma pedido', () => {
    expect(topicName('banco', 'en')).toBe('Databases')
    expect(topicName('banco', 'pt')).toBe('Bancos de dados')
  })

  it('sem idioma, o nome sai em inglês, como as telas de hoje esperam', () => {
    expect(topicName('banco')).toBe('Databases')
  })

  it('um assunto criado pela pessoa aparece como ela escreveu, nos dois idiomas', () => {
    expect(topicName('Direito')).toBe('Direito')
    expect(topicName('Direito', 'pt')).toBe('Direito')
  })

  it('todo assunto tem nome nos dois idiomas', () => {
    expect(TOPICS.filter(({ name, namePt }) => !name.trim() || !namePt.trim())).toEqual([])
  })

  // A importação de cartões procura o assunto pelo id e pelos dois nomes
  it('um nome nunca serve a dois assuntos', () => {
    const owners = new Map<string, string>()
    const repeated = TOPICS.flatMap(({ id, name, namePt }) =>
      [id, name, namePt].filter((text) => {
        const key = text.toLowerCase()
        const owner = owners.get(key) ?? id
        owners.set(key, owner)
        return owner !== id
      }),
    )
    expect(repeated).toEqual([])
  })
})

describe('textos da revisão usados em mais de uma área', () => {
  it('WEB-06: os níveis têm nome nos dois idiomas', () => {
    expect(en.common.levels).toEqual({ beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' })
    expect(pt.common.levels).toEqual({ beginner: 'Iniciante', intermediate: 'Intermediário', advanced: 'Avançado' })
  })

  it('WEB-06: as situações têm nome nos dois idiomas, e um conceito novo não tem palavra', () => {
    expect(en.common.statuses).toEqual({ learning: 'Learning', solid: 'Solid' })
    expect(pt.common.statuses).toEqual({ learning: 'Aprendendo', solid: 'Firme' })
  })

  it.each([
    [0, '0 cards', '0 cartões', '0 blanks', '0 lacunas'],
    [1, '1 card', '1 cartão', '1 blank', '1 lacuna'],
    [2, '2 cards', '2 cartões', '2 blanks', '2 lacunas'],
  ])('WEB-06.4: com %i, só o 1 fica no singular', (n, cards, cardsPt, blanks, blanksPt) => {
    expect(en.common.cards(n)).toBe(cards)
    expect(pt.common.cards(n)).toBe(cardsPt)
    expect(en.common.blanks(n)).toBe(blanks)
    expect(pt.common.blanks(n)).toBe(blanksPt)
  })
})
