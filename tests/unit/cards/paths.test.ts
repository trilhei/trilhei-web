import { like } from '../../helpers/like'
import { beforeAll, describe, expect, it } from 'vitest'
import { loadReadyCards } from '@/cards/catalog'
import { normalizeGoal } from '@/goals/model'
import {
  PATHS,
  missingBasics,
  conceptById,
  suggestedConcept,
  conceptAddress,
  conceptStatus,
  pathById,
  pathName,
} from '@/cards/paths'
import type { Card } from '@/cards/model'
import type { Step } from '@/goals/model'
import type { CardReviews } from '@/cards/schedule'
import type { CardReview } from '@/cards/schedule'

let cards: Card[]
beforeAll(async () => {
  cards = await loadReadyCards()
})

const path = pathById('concorrencia')
const ofTheme = (id: string) =>
  cards.filter(({ topic, theme }) => topic === conceptById(id)!.topic && theme === conceptById(id)!.theme)
// passo 0 quer dizer que a última revisão foi um erro
const answeredItems = (id: string, hits: number, misses = 0) =>
  Object.fromEntries(
    ofTheme(id)
      .slice(0, hits + misses)
      .map((card, i) => [card.id, { stage: i < hits ? 1 : 0, reviews: 1, misses: i < hits ? 0 : 1 }]),
  ) as CardReviews
const status = (id: string, cardReviews: CardReviews, list = cards) =>
  conceptStatus(conceptById(id)!, list, cardReviews)
const suggested = (cardReviews: CardReviews) => suggestedConcept(path!, { cards, cardReviews })?.id

describe('conteúdo das trilhas', () => {
  it('a primeira trilha tem os seis conceitos na ordem aprovada', () => {
    expect(PATHS).toHaveLength(1)
    expect(path!.name).toBe('Concurrency in practice')
    expect(path!.concepts.map(({ theme }) => theme)).toEqual([
      'Processos e threads',
      'Memória',
      'Concorrência',
      'Tarefas ao mesmo tempo',
      'Transações',
      'Falhas entre serviços',
    ])
  })

  it('cada trilha tem o nome nos dois idiomas', () => {
    expect(pathName(path!, 'en')).toBe('Concurrency in practice')
    expect(pathName(path!, 'pt')).toBe('Concorrência na prática')
    for (const item of PATHS) expect([item.name.trim(), item.namePt.trim()], item.id).not.toContain('')
  })

  it('todo conceito aponta para um tema que tem cartões', () => {
    for (const { concepts } of PATHS) {
      for (const { id } of concepts) expect(ofTheme(id).length, id).toBeGreaterThan(0)
    }
  })

  it('a base existe e vem sempre antes de quem se apoia nela, então não há ciclo', () => {
    for (const { concepts } of PATHS) {
      const order = concepts.map(({ id }) => id)
      concepts.forEach(({ id, basics }, i) => {
        for (const base of basics) expect(order.slice(0, i), `${base} antes de ${id}`).toContain(base)
      })
    }
  })

  it('um id que não existe devolve undefined', () => {
    expect(pathById('outra')).toBeUndefined()
    expect(conceptById('outro')).toBeUndefined()
    expect(conceptById(null as unknown as string)).toBeUndefined()
  })
})

describe('conceptStatus', () => {
  it.each([
    ['nenhuma resposta', [0, 0], 'new'],
    ['1 de 6 respondido', [1, 0], 'learning'],
    ['só um erro', [0, 1], 'learning'],
    ['5 respondidos, 3 certos', [3, 2], 'learning'],
    ['5 respondidos, 4 certos', [4, 1], 'solid'],
  ])('%s', (_, [hits, misses], expected) => {
    expect(status('so-processos', answeredItems('so-processos', hits, misses))).toBe(expected)
  })

  it('um conceito sem cartões é novo, e não firme', () => {
    expect(status('so-processos', {}, [])).toBe('new')
  })

  it('conta os cartões da pessoa no mesmo tema, e não os de outros', () => {
    const { topic, theme } = conceptById('so-processos')!
    const hers = { id: 'dela', topic, theme }
    expect(status('so-processos', { dela: { stage: 1 } as CardReview }, [...cards, like(hers)])).toBe('learning')
    expect(status('so-processos', answeredItems('so-memoria', 6))).toBe('new')
  })
})

describe('suggestedConcept', () => {
  it('é o primeiro da ordem que não está firme, mesmo com outro à frente já firme', () => {
    expect(suggested({})).toBe('so-processos')
    expect(suggested(answeredItems('bd-transacoes', 6))).toBe('so-processos')
    expect(suggested(answeredItems('so-processos', 5))).toBe('so-memoria')
  })

  describe('para quem segue', () => {
    const TODAY = '2026-12-29'
    const stepOfConcept = (id: string, doneDate: string | null = null) => ({
      id: `e-${id}`,
      title: id,
      conceptId: id,
      doneDate,
    })
    const suggestedFollowing = (...steps: Step[]) => {
      const goal = normalizeGoal({ id: 'm', name: 'T', pathId: path!.id, modules: [{ id: 'x', name: '', steps }] })!
      return suggestedConcept(path!, { cards, cardReviews: answeredItems('so-memoria', 6), goal })?.id
    }

    it('é a próxima etapa pendente da meta, na ordem dela', () => {
      expect(
        suggestedFollowing(
          stepOfConcept('so-memoria', TODAY),
          stepOfConcept('eng-falhas'),
          stepOfConcept('py-tarefas'),
        ),
      ).toBe('eng-falhas')
      expect(suggestedFollowing(stepOfConcept('so-memoria'), stepOfConcept('eng-falhas'))).toBe('so-memoria')
    })

    it('pula as etapas próprias e as de um conceito que saiu do app', () => {
      expect(
        suggestedFollowing({ id: 'e', title: 'Minha' } as Step, stepOfConcept('saiu'), stepOfConcept('py-tarefas')),
      ).toBe('py-tarefas')
    })

    it('sem etapa pendente com conceito, não sugere nada', () => {
      expect(
        suggestedFollowing(stepOfConcept('so-memoria', TODAY), { id: 'e', title: 'Minha' } as Step),
      ).toBeUndefined()
    })
  })

  it('com todos firmes, não sugere nada', () => {
    expect(suggested(Object.assign({}, ...path!.concepts.map(({ id }) => answeredItems(id, 6))))).toBeUndefined()
  })
})

describe('missingBasics', () => {
  const missingItems = (id: string, cardReviews: CardReviews) =>
    missingBasics(conceptById(id)!, cards, cardReviews).map((base) => base.id)

  it('traz a base que ainda não está firme, e só ela', () => {
    expect(missingItems('so-concorrencia', {})).toEqual(['so-processos'])
    expect(missingItems('so-concorrencia', answeredItems('so-processos', 3, 2))).toEqual(['so-processos'])
    expect(missingItems('so-concorrencia', answeredItems('so-processos', 4, 1))).toEqual([])
  })

  it('só olha um passo atrás, sem a base da base', () => {
    expect(missingItems('eng-falhas', {})).toEqual(['bd-transacoes'])
  })

  it('não traz nada para um tema sem base, fora das trilhas ou não escolhido', () => {
    expect(missingItems('so-processos', {})).toEqual([])
    for (const theme of ['DNS', null]) expect(missingBasics({ topic: 'redes', theme: theme! }, cards, {})).toEqual([])
  })
})

it('o endereço leva ao tema e, dentro de uma trilha, guarda para onde voltar', () => {
  const concept = conceptById('bd-transacoes')
  expect(conceptAddress(concept!)).toBe('/review/banco?concept=bd-transacoes')
  expect(conceptAddress(concept!, 'concorrencia')).toBe('/review/banco?concept=bd-transacoes&path=concorrencia')
})
