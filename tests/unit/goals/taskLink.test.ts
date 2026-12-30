import { describe, expect, it } from 'vitest'
import { stepOfTask, goalOfPath } from '@/goals/taskLink'
import { normalizeGoals } from '@/goals/model'
import { metaDeTeste } from '../../helpers/metas'

const list = (...extras: object[]) =>
  normalizeGoals(extras.map((extra, i) => metaDeTeste({ id: `m${i}`, pathId: 't', ...extra })))

describe('goalOfPath', () => {
  it('é a primeira meta aberta daquela trilha', () => {
    const completedAt = '2026-12-29T12:00:00.000Z'
    expect(goalOfPath(list({ completedAt }, { pathId: 'outra' }, {}, {}), 't')!.id).toBe('m2')
    expect(goalOfPath(list({ completedAt }), 't')).toBeUndefined()
    expect(goalOfPath([], 't')).toBeUndefined()
  })

  it('uma meta comum não é de nenhuma trilha', () => {
    expect(goalOfPath(list({ pathId: null }), undefined as unknown as null)).toBeUndefined()
    expect(goalOfPath(list({ pathId: null }), null)).toBeUndefined()
  })
})

it('etapaDaTarefa encontra a etapa pelo id guardado na tarefa', () => {
  expect(stepOfTask(list({}), 'c')!.title).toBe('useState')
  for (const id of ['z', null, undefined]) expect(stepOfTask(list({}), id!)).toBeUndefined()
})
