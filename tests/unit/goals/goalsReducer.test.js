import { describe, expect, it, vi } from 'vitest'
import { goalsReducer } from '@/goals/goalsReducer'
import { stepsOf, normalizeGoal } from '@/goals/model'
import { loadGoals, saveGoals } from '@/goals/storage'

const congelar = (value) => {
  if (typeof value === 'object' && value !== null) Object.values(Object.freeze(value)).forEach(congelar)
  return value
}
const step = (id, feitaEm = null) => ({ id, titulo: id.toUpperCase(), feitaEm })
const metas = () =>
  congelar([
    normalizeGoal({
      id: 'm',
      nome: 'React',
      periodo: 'ano',
      fimDoPeriodo: '2026-12-31',
      criadaEm: '2026-12-01T12:00:00.000Z',
      ritmo: { porDia: 1, dias: [1, 2, 3, 4, 5] },
      ultimoDia: '2026-12-29',
      modulos: [
        { id: 'x', nome: 'X', etapas: [step('a', '2026-12-28'), step('b')] },
        { id: 'y', nome: 'Y', etapas: [step('c')] },
      ],
    }),
  ])
const change = (action, state = metas()) => goalsReducer(state, { id: 'm', ...action })[0]
const ordem = (goal) =>
  stepsOf(goal)
    .map(({ id }) => id)
    .join('')

describe('goalsReducer', () => {
  it('renomear, mover e excluir etapas mantém o conceito das que ficam', () => {
    const etapas = ['a', 'b', 'c'].map((id) => ({ ...step(id), conceitoId: `de-${id}` }))
    let state = congelar([
      normalizeGoal({ id: 'm', nome: 'T', trilhaId: 't', modulos: [{ id: 'x', nome: '', etapas }] }),
    ])
    for (const action of [
      { type: 'renomearEtapa', stepId: 'a', titulo: 'Outro' },
      { type: 'moverEtapa', moduleId: 'x', from: 0, to: 2 },
      { type: 'removerEtapa', stepId: 'b' },
      { type: 'rename', nome: 'Outra' },
    ])
      state = congelar(goalsReducer(state, { id: 'm', ...action }))
    expect(state[0].trilhaId).toBe('t')
    expect(stepsOf(state[0]).map(({ titulo, conceitoId }) => [titulo, conceitoId])).toEqual([
      ['C', 'de-c'],
      ['Outro', 'de-a'],
    ])
  })

  it('renomeia, troca o período, pausa, conclui e reabre, sem alterar o estado anterior', () => {
    expect(change({ type: 'rename', nome: ' Vue ' }).nome).toBe('Vue')
    expect(change({ type: 'rename', nome: ' ' }).nome).toBe('React')
    expect(change({ type: 'setPeriod', periodo: 'mes', next: true, today: '2026-12-29' })).toMatchObject({
      periodo: 'mes',
      fimDoPeriodo: '2027-01-31',
    })
    expect(change({ type: 'pause', pausada: true }).pausada).toBe(true)
    const concluida = change({ type: 'complete', now: 'X' })
    expect(concluida.concluidaEm).toBe('X')
    expect(change({ type: 'reopen' }, congelar([concluida])).concluidaEm).toBeNull()
  })

  it('trocar o ritmo zera o último dia, para valer no mesmo dia', () => {
    expect(change({ type: 'setPace', ritmo: { porDia: 2, dias: [0] } })).toMatchObject({
      ritmo: { porDia: 2, dias: [0] },
      ultimoDia: null,
    })
    expect(change({ type: 'setPace', ritmo: null }).ritmo).toBeNull()
  })

  it('acrescentar etapas só zera o último dia quando não havia nada pendente', () => {
    const modulos = [{ id: 'z', nome: 'Z', etapas: [step('d')] }]
    const comPendente = change({ type: 'acrescentar', modulos })
    expect([ordem(comPendente), comPendente.ultimoDia]).toEqual(['abcd', '2026-12-29'])
    const tudoFeito = congelar([
      { ...metas()[0], modulos: [{ id: 'x', nome: 'X', etapas: [step('a', '2026-12-28')] }] },
    ])
    expect(change({ type: 'acrescentar', modulos }, tudoFeito).ultimoDia).toBeNull()
  })

  it('etapas sem nome de módulo entram no último módulo', () => {
    const goal = change({ type: 'acrescentar', modulos: [{ id: 'z', nome: '', etapas: [step('d')] }] })
    expect(goal.modulos.map((m) => m.etapas.length)).toEqual([2, 2])
  })

  it('renomeia, move e remove etapas e módulos', () => {
    expect(stepsOf(change({ type: 'renomearEtapa', stepId: 'b', titulo: ' new ' }))[1].titulo).toBe('new')
    expect(stepsOf(change({ type: 'renomearEtapa', stepId: 'b', titulo: '' }))[1].titulo).toBe('B')
    expect(ordem(change({ type: 'moverEtapa', moduleId: 'x', from: 0, to: 1 }))).toBe('bac')
    expect(ordem(change({ type: 'removerEtapa', stepId: 'a' }))).toBe('bc')
    expect(change({ type: 'renomearModulo', moduleId: 'x', nome: 'Novo' }).modulos[0].nome).toBe('Novo')
    expect(ordem(change({ type: 'moverModulo', from: 1, to: 0 }))).toBe('cab')
    expect(ordem(change({ type: 'removerModulo', moduleId: 'x' }))).toBe('c')
  })

  it('marcar e desmarcar uma etapa guarda o dia, e a última não conclui a meta', () => {
    expect(stepsOf(change({ type: 'marcarEtapa', stepId: 'b', day: '2026-12-29' }))[1].feitaEm).toBe('2026-12-29')
    expect(stepsOf(change({ type: 'marcarEtapa', stepId: 'a', day: null }))[0].feitaEm).toBeNull()
    const ultima = [
      { type: 'marcarEtapa', stepId: 'b', day: '2026-12-29' },
      { type: 'marcarEtapa', stepId: 'c', day: '2026-12-29' },
    ].reduce((state, action) => goalsReducer(state, { id: 'm', ...action }), metas())
    expect(ultima[0].concluidaEm).toBeNull()
  })

  it('excluir e devolver mantém a posição, e devolver duas vezes não repete', () => {
    const [goal] = metas()
    const vazio = goalsReducer(metas(), { type: 'excluir', id: 'm' })
    expect(vazio).toEqual([])
    const devolvida = goalsReducer(vazio, { type: 'devolver', goal, index: 0 })
    expect(goalsReducer(devolvida, { type: 'devolver', goal, index: 0 })).toEqual([goal])
  })

  it('importar junta só as metas novas, ou substitui', () => {
    const nova = { ...metas()[0], id: 'n' }
    const alterada = { ...metas()[0], nome: 'Outra' }
    expect(
      goalsReducer(metas(), { type: 'import', metas: [alterada, nova], mode: 'merge' }).map(
        ({ nome, id }) => id + nome,
      ),
    ).toEqual(['mReact', 'nReact'])
    expect(goalsReducer(metas(), { type: 'import', metas: [nova], mode: 'replace' })).toEqual([nova])
  })
})

describe('storage das metas', () => {
  it('metas corrompidas abrem vazias, guardam o original e não tocam nas tarefas', () => {
    localStorage.clear()
    localStorage.setItem('tasks', '[{"id":"t"}]')
    localStorage.setItem('metas', '{quebrado')
    expect(loadGoals(localStorage)).toEqual({ metas: [], corrupted: true })
    expect(localStorage.getItem('metas_backup')).toBe('{quebrado')
    expect(localStorage.getItem('tasks')).toBe('[{"id":"t"}]')
  })

  it('o que foi salvo volta igual, e falta de espaço devolve falso', () => {
    localStorage.clear()
    expect(loadGoals(localStorage)).toEqual({ metas: [], corrupted: false })
    expect(saveGoals(localStorage, metas())).toBe(true)
    expect(loadGoals(localStorage).metas).toEqual(metas())
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(
      saveGoals(
        {
          setItem: () => {
            throw new Error('cheio')
          },
        },
        [],
      ),
    ).toBe(false)
    vi.restoreAllMocks()
  })
})
