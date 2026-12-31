import { describe, expect, it } from 'vitest'
import { esgotarTempo, responder, situacao } from '@/cards/revisao'

const HOJE = '2026-12-29'
const vencido = (passo) => ({ passo, proxima: HOJE, ultima: '2026-12-01', vezes: 3, erros: 1 })
const treino = (passo) => ({ passo, proxima: '2027-01-05', ultima: '2026-12-01', vezes: 3, erros: 1 })
const r = (record, certo, formato = 'flashcards') => responder(record, { certo, formato, today: HOJE })

describe('situacao', () => {
  it.each([
    [undefined, 'new'],
    [vencido(2), 'vencido'],
    [{ ...vencido(2), proxima: '2026-12-01' }, 'vencido'],
    [treino(2), 'treino'],
  ])('%j é %s', (record, esperado) => {
    expect(situacao(record, HOJE)).toBe(esperado)
  })
})

describe('responder', () => {
  it('cartão novo certo volta em 3 dias', () => {
    expect(r(undefined, true)).toEqual({ passo: 1, proxima: '2027-01-01', ultima: HOJE, vezes: 1, erros: 0 })
  })

  it('cartão novo errado volta no dia seguinte', () => {
    expect(r(undefined, false)).toEqual({ passo: 0, proxima: '2026-12-30', ultima: HOJE, vezes: 1, erros: 1 })
  })

  it.each([
    [0, 1, '2027-01-01'],
    [1, 2, '2027-01-05'],
    [2, 3, '2027-01-13'],
    [3, 4, '2027-01-28'],
    [4, 5, '2027-02-27'],
    [5, 5, '2027-02-27'],
  ])('vencido no passo %i e certo vai para o %i', (passo, newItem, proxima) => {
    expect(r(vencido(passo), true)).toEqual({ passo: newItem, proxima, ultima: HOJE, vezes: 4, erros: 1 })
  })

  it('vencido e errado recomeça do dia seguinte', () => {
    expect(r(vencido(4), false)).toEqual({ passo: 0, proxima: '2026-12-30', ultima: HOJE, vezes: 4, erros: 2 })
  })

  it.each([
    [undefined, 1, '2027-01-01'],
    [vencido(1), 2, '2027-01-05'],
    [vencido(2), 2, '2027-01-05'],
    [vencido(4), 4, '2027-01-28'],
  ])('em verdadeiro ou falso, o acerto avança só até 7 dias', (record, passo, proxima) => {
    expect(r(record, true, 'verdadeiro-falso')).toMatchObject({ passo, proxima })
  })

  it('de treino, o registro não muda', () => {
    const record = treino(3)
    expect(r(record, true)).toBe(record)
    expect(r(record, false)).toBe(record)
  })
})

describe('esgotarTempo', () => {
  it('vencido mantém o passo e os contadores, e volta amanhã', () => {
    expect(esgotarTempo(vencido(4), HOJE)).toEqual({
      passo: 4,
      proxima: '2026-12-30',
      ultima: HOJE,
      vezes: 3,
      erros: 1,
    })
  })

  it('certo no dia seguinte, avança a partir do passo mantido', () => {
    const tomorrow = { certo: true, formato: 'alternativas', today: '2026-12-30' }
    expect(responder(esgotarTempo(vencido(4), HOJE), tomorrow)).toMatchObject({ passo: 5, proxima: '2027-02-28' })
  })

  it('novo continua novo, e o de treino não muda', () => {
    const record = treino(3)
    expect(esgotarTempo(undefined, HOJE)).toBeUndefined()
    expect(esgotarTempo(record, HOJE)).toBe(record)
  })
})
