import { describe, expect, it } from 'vitest'
import { criarTarefa } from '@/tasks/model'
import { tasksReducer } from '@/tasks/tasksReducer'

const HOJE = '2026-12-23'
const NOW = new Date(2026, 11, 23, 10, 0).toISOString()
const t = (id, extra) => Object.freeze({ ...criarTarefa(id, '', NOW, id, extra), ...extra })
const planejar = (tasks, id, secao, vizinhos) =>
  tasksReducer(Object.freeze(tasks), { type: 'plan', id, secao, today: HOJE, ...vizinhos })
const ids = (tasks) => tasks.map(({ id }) => id)
const achar = (tasks, id) => tasks.find((task) => task.id === id)

describe('planejar o dia', () => {
  it('de Later para Today: entra na posição pedida, com o mesmo prazo', () => {
    const list = [t('h1', { todaySince: HOJE }), t('h2', { todaySince: HOJE }), t('d', { dueDate: '2026-12-30' })]
    const nova = planejar(list, 'd', 'today', { antesDe: 'h2', depoisDe: 'h1' })
    expect(ids(nova)).toEqual(['h1', 'd', 'h2'])
    expect(achar(nova, 'd')).toEqual({ ...list[2], todaySince: HOJE })
  })

  it.each([[null], ['2026-12-30']])('de Today para Later com prazo %s: só sai de Today', (dueDate) => {
    const [nova] = planejar([t('a', { todaySince: HOJE, dueDate })], 'a', 'depois')
    expect(nova).toMatchObject({ todaySince: null, dueDate })
  })

  it.each([
    ['vence hoje', HOJE],
    ['está atrasada', '2026-12-01'],
  ])('de Today para Later quando %s: prazo amanhã', (_, dueDate) => {
    const nova = planejar([t('a', { todaySince: HOJE, dueDate, repeat: 'diaria' })], 'a', 'depois')
    expect(nova).toHaveLength(1)
    expect(nova[0]).toMatchObject({ todaySince: null, dueDate: '2026-12-24', repeat: 'diaria' })
  })

  it('concluída não muda de seção, mas pode ser reordenada na dela', () => {
    const feita = t('a', { todaySince: HOJE, iscompleted: true, completedAt: NOW })
    const list = [feita, t('b', { todaySince: HOJE }), t('c')]
    expect(planejar(list, 'a', 'depois', { antesDe: 'c' })).toBe(list)
    expect(ids(planejar(list, 'a', 'today', { depoisDe: 'b' }))).toEqual(['b', 'a', 'c'])
  })

  it('se outra aba mudou a lista, usa o vizinho que sobrou ou mantém a posição', () => {
    const list = [t('a'), t('b'), t('c')]
    expect(ids(planejar(list, 'a', 'depois', { antesDe: 'sumiu', depoisDe: 'c' }))).toEqual(['b', 'c', 'a'])
    expect(ids(planejar(list, 'b', 'today', { antesDe: 'sumiu', depoisDe: 'sumiu' }))).toEqual(['a', 'b', 'c'])
    expect(planejar(list, 'sumiu', 'today')).toBe(list)
  })

  it('desfazer devolve seção, posição e prazo, e mantém o que mudou depois', () => {
    const list = [t('a', { todaySince: HOJE, dueDate: HOJE }), t('b')]
    const adiada = planejar(list, 'a', 'depois', { depoisDe: 'b' }).map((task) => ({
      ...task,
      title: `${task.title}!`,
    }))
    const voltar = { type: 'unplan', id: 'a', todaySince: HOJE, dueDate: HOJE, index: 0 }
    const nova = tasksReducer(adiada, voltar)
    expect(ids(nova)).toEqual(['a', 'b'])
    expect(nova[0]).toEqual({ ...list[0], title: 'a!' })
    const concluida = adiada.map((task) => ({ ...task, iscompleted: true }))
    expect(tasksReducer(concluida, voltar)).toBe(concluida)
  })
})

describe('adiar sem estragar a rotina', () => {
  const concluirNoDia = (tasks, ano, mes, day) =>
    tasksReducer(tasks, { type: 'toggle', id: 'a', now: new Date(ano, mes, day, 9).toISOString(), nextId: 'n' })
  const adiar = (task, today) => tasksReducer([task], { type: 'plan', id: 'a', secao: 'depois', today })

  it('semanal de segunda, feita na terça: a próxima é na segunda', () => {
    const adiada = adiar(t('a', { dueDate: '2026-12-21', repeat: 'semanal' }), '2026-12-21')
    expect(adiada[0].dueDate).toBe('2026-12-22')
    expect(concluirNoDia(adiada, 2026, 11, 22)[1]).toMatchObject({ dueDate: '2026-12-28', repeatWeekday: 1 })
  })

  it('mensal do dia 31, feita no dia 1º: a próxima é no dia 31', () => {
    const adiada = adiar(t('a', { dueDate: '2026-12-31', repeat: 'mensal' }), '2026-12-31')
    expect(adiada[0].dueDate).toBe('2027-01-01')
    expect(concluirNoDia(adiada, 2027, 0, 1)[1]).toMatchObject({ dueDate: '2027-01-31', repeatDay: 31 })
  })

  it('mensal do dia 8, feita no dia 9: a próxima é no dia 8 do outro mês', () => {
    const adiada = adiar(t('a', { dueDate: '2027-01-08', repeat: 'mensal' }), '2027-01-08')
    expect(concluirNoDia(adiada, 2027, 0, 9)[1].dueDate).toBe('2027-02-08')
  })

  it('mudar o prazo nos detalhes muda o dia da rotina', () => {
    const adiada = adiar(t('a', { dueDate: '2026-12-21', repeat: 'semanal' }), '2026-12-21')
    const mudada = tasksReducer(adiada, { type: 'setDue', id: 'a', day: '2026-12-24' })
    expect(concluirNoDia(mudada, 2026, 11, 24)[1].dueDate).toBe('2026-12-31')
  })
})
