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
} from '@/cards/paths'

let cartoes
beforeAll(async () => {
  cartoes = await loadReadyCards()
})

const path = pathById('concorrencia')
const ofTheme = (id) =>
  cartoes.filter(({ assunto, tema }) => assunto === conceptById(id).assunto && tema === conceptById(id).tema)
// passo 0 quer dizer que a última revisão foi um erro
const answeredItems = (id, acertos, erros = 0) =>
  Object.fromEntries(
    ofTheme(id)
      .slice(0, acertos + erros)
      .map((cartao, i) => [cartao.id, { passo: i < acertos ? 1 : 0, vezes: 1, erros: i < acertos ? 0 : 1 }]),
  )
const status = (id, revisoes, list = cartoes) => conceptStatus(conceptById(id), list, revisoes)
const suggested = (revisoes) => suggestedConcept(path, { cartoes, revisoes })?.id

describe('conteúdo das trilhas', () => {
  it('a primeira trilha tem os seis conceitos na ordem aprovada', () => {
    expect(PATHS).toHaveLength(1)
    expect(path.nome).toBe('Concurrency in practice')
    expect(path.conceitos.map(({ tema }) => tema)).toEqual([
      'Processos e threads',
      'Memória',
      'Concorrência',
      'Tarefas ao mesmo tempo',
      'Transações',
      'Falhas entre serviços',
    ])
  })

  it('todo conceito aponta para um tema que tem cartões', () => {
    for (const { conceitos } of PATHS) {
      for (const { id } of conceitos) expect(ofTheme(id).length, id).toBeGreaterThan(0)
    }
  })

  it('a base existe e vem sempre antes de quem se apoia nela, então não há ciclo', () => {
    for (const { conceitos } of PATHS) {
      const order = conceitos.map(({ id }) => id)
      conceitos.forEach(({ id, ajudam }, i) => {
        for (const base of ajudam) expect(order.slice(0, i), `${base} antes de ${id}`).toContain(base)
      })
    }
  })

  it('um id que não existe devolve undefined', () => {
    expect(pathById('outra')).toBeUndefined()
    expect(conceptById('outro')).toBeUndefined()
    expect(conceptById(null)).toBeUndefined()
  })
})

describe('conceptStatus', () => {
  it.each([
    ['nenhuma resposta', [0, 0], 'new'],
    ['1 de 6 respondido', [1, 0], 'learning'],
    ['só um erro', [0, 1], 'learning'],
    ['5 respondidos, 3 certos', [3, 2], 'learning'],
    ['5 respondidos, 4 certos', [4, 1], 'solid'],
  ])('%s', (_, [acertos, erros], esperado) => {
    expect(status('so-processos', answeredItems('so-processos', acertos, erros))).toBe(esperado)
  })

  it('um conceito sem cartões é novo, e não firme', () => {
    expect(status('so-processos', {}, [])).toBe('new')
  })

  it('conta os cartões da pessoa no mesmo tema, e não os de outros', () => {
    const { assunto, tema } = conceptById('so-processos')
    const dela = { id: 'dela', assunto, tema }
    expect(status('so-processos', { dela: { passo: 1 } }, [...cartoes, dela])).toBe('learning')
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
    const doConceito = (id, feitaEm = null) => ({ id: `e-${id}`, titulo: id, conceitoId: id, feitaEm })
    const seguindo = (...etapas) => {
      const goal = normalizeGoal({ id: 'm', nome: 'T', trilhaId: path.id, modulos: [{ id: 'x', nome: '', etapas }] })
      return suggestedConcept(path, { cartoes, revisoes: answeredItems('so-memoria', 6), goal })?.id
    }

    it('é a próxima etapa pendente da meta, na ordem dela', () => {
      expect(seguindo(doConceito('so-memoria', TODAY), doConceito('eng-falhas'), doConceito('py-tarefas'))).toBe(
        'eng-falhas',
      )
      expect(seguindo(doConceito('so-memoria'), doConceito('eng-falhas'))).toBe('so-memoria')
    })

    it('pula as etapas próprias e as de um conceito que saiu do app', () => {
      expect(seguindo({ id: 'e', titulo: 'Minha' }, doConceito('saiu'), doConceito('py-tarefas'))).toBe('py-tarefas')
    })

    it('sem etapa pendente com conceito, não sugere nada', () => {
      expect(seguindo(doConceito('so-memoria', TODAY), { id: 'e', titulo: 'Minha' })).toBeUndefined()
    })
  })

  it('com todos firmes, não sugere nada', () => {
    expect(suggested(Object.assign({}, ...path.conceitos.map(({ id }) => answeredItems(id, 6))))).toBeUndefined()
  })
})

describe('missingBasics', () => {
  const missingItems = (id, revisoes) => missingBasics(conceptById(id), cartoes, revisoes).map((base) => base.id)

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
    for (const tema of ['DNS', null]) expect(missingBasics({ assunto: 'redes', tema }, cartoes, {})).toEqual([])
  })
})

it('o endereço leva ao tema e, dentro de uma trilha, guarda para onde voltar', () => {
  const concept = conceptById('bd-transacoes')
  expect(conceptAddress(concept)).toBe('/review/banco?concept=bd-transacoes')
  expect(conceptAddress(concept, 'concorrencia')).toBe('/review/banco?concept=bd-transacoes&path=concorrencia')
})
