import { describe, expect, it } from 'vitest'
import { normalizeCard } from '@/cards/model'

const options = [
  { text: 'TCP', correct: true, reason: 'Confirma a entrega.', statement: 'O TCP confirma a entrega.' },
  { text: 'UDP', correct: false, reason: 'Não confirma.', statement: '' },
]
const valid = { id: 'a', topic: 'redes', theme: 'Transporte', level: 'beginner', question: 'Qual?', options }

describe('normalizeCard', () => {
  it('mantém um cartão com alternativas e diz o tipo', () => {
    expect(normalizeCard(valid)).toEqual({ ...valid, type: 'options', hint: '', answer: '', source: null })
  })

  it('um cartão no formato antigo, sem afirmações, continua valendo', () => {
    const oldOnes = options.map(({ text, correct, reason }) => ({ text, correct, reason }))
    const card = normalizeCard({ ...valid, options: oldOnes })
    expect(card!.options).toEqual(oldOnes.map((option) => ({ ...option, statement: '' })))
  })

  it('aceita uma pergunta aberta, com resposta e sem alternativas', () => {
    const card = normalizeCard({ id: 'b', topic: 'git', question: 'O que é?', answer: 'Isto.' })
    expect(card).toMatchObject({ type: 'open', answer: 'Isto.', options: [], theme: 'Geral', level: null })
  })

  it.each([
    ['sem id', { ...valid, id: '' }],
    ['sem assunto', { ...valid, topic: undefined }],
    ['sem pergunta', { ...valid, question: '  ' }],
    ['sem alternativa certa e sem resposta', { ...valid, options: options.map((a) => ({ ...a, correct: false })) }],
    ['com duas alternativas certas', { ...valid, options: options.map((a) => ({ ...a, correct: true })) }],
    ['que não é objeto', 5],
    ['nulo', null],
  ])('descarta um cartão %s', (_, raw) => {
    expect(normalizeCard(raw)).toBeNull()
  })

  it('um nível desconhecido vira nulo, e o cartão continua valendo', () => {
    expect(normalizeCard({ ...valid, level: 'mestre' })).toMatchObject({ id: 'a', level: null })
  })

  it('a fonte só vale com endereço https', () => {
    const source = { title: 'RFC', url: 'https://exemplo.org' }
    expect(normalizeCard({ ...valid, source })!.source).toEqual(source)
    expect(normalizeCard({ ...valid, source: { title: 'X', url: 'javascript:alert(1)' } })!.source).toBeNull()
  })
})
