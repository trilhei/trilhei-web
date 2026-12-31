import { describe, expect, it } from 'vitest'
import { etapaDaTarefa, metaDaTrilha } from '@/metas/ligacao'
import { normalizarMetas } from '@/metas/model'
import { metaDeTeste } from '../../helpers/metas'

const list = (...extras) =>
  normalizarMetas(extras.map((extra, i) => metaDeTeste({ id: `m${i}`, trilhaId: 't', ...extra })))

describe('metaDaTrilha', () => {
  it('é a primeira meta aberta daquela trilha', () => {
    const concluidaEm = '2026-12-29T12:00:00.000Z'
    expect(metaDaTrilha(list({ concluidaEm }, { trilhaId: 'outra' }, {}, {}), 't').id).toBe('m2')
    expect(metaDaTrilha(list({ concluidaEm }), 't')).toBeUndefined()
    expect(metaDaTrilha([], 't')).toBeUndefined()
  })

  it('uma meta comum não é de nenhuma trilha', () => {
    expect(metaDaTrilha(list({ trilhaId: null }), undefined)).toBeUndefined()
    expect(metaDaTrilha(list({ trilhaId: null }), null)).toBeUndefined()
  })
})

it('etapaDaTarefa encontra a etapa pelo id guardado na tarefa', () => {
  expect(etapaDaTarefa(list({}), 'c').titulo).toBe('useState')
  for (const id of ['z', null, undefined]) expect(etapaDaTarefa(list({}), id)).toBeUndefined()
})
