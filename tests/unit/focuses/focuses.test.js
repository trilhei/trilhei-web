import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFocus, mergeFocuses, normalizeFocuses } from '@/focuses/focuses'
import { loadFocuses, clearOldFocuses, recordFocus } from '@/focuses/storage'

const AGORA = Date.parse('2026-12-23T12:00:00.000Z')
const foco = (taskId = 'a', instant = AGORA) => createFocus({ taskId, title: 'Tarefa', instant, minutos: 10 })

describe('focos', () => {
  it('o id depende só da tarefa e do horário', () => {
    expect(foco()).toEqual({
      id: `a:${AGORA}`,
      taskId: 'a',
      title: 'Tarefa',
      em: '2026-12-23T12:00:00.000Z',
      minutos: 10,
    })
  })

  it('juntar não repete ids e devolve a mesma lista se nada mudou', () => {
    const list = [foco()]
    expect(mergeFocuses(list, [foco()])).toBe(list)
    expect(mergeFocuses(list, [foco('b'), foco('b')])).toEqual([foco(), foco('b')])
  })

  it('normalizar descarta só os registros inválidos', () => {
    const bom = foco()
    expect(
      normalizeFocuses([bom, null, 3, { ...bom, em: 'ontem' }, { ...bom, id: '' }, { ...bom, taskId: 7 }]),
    ).toEqual([bom])
    expect(normalizeFocuses({})).toEqual([])
  })

  it.each([undefined, null, 0, 7, '10', 600])('minutos %j, ausente ou fora das opções, valem 25', (minutos) => {
    expect(normalizeFocuses([{ ...foco(), minutos }])).toEqual([{ ...foco(), minutos: 25 }])
  })
})

describe('armazenamento dos focos', () => {
  beforeEach(() => localStorage.clear())

  it('registrar grava uma vez e diz se era novo', () => {
    expect(recordFocus(localStorage, foco())).toBe(true)
    expect(recordFocus(localStorage, foco())).toBe(false)
    expect(loadFocuses(localStorage)).toEqual([foco()])
  })

  it('texto ilegível vira lista vazia', () => {
    localStorage.setItem('focos', '{x')
    expect(loadFocuses(localStorage)).toEqual([])
  })

  it('sem espaço para gravar, o foco ainda conta', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const cheio = {
      getItem: () => null,
      setItem: () => {
        throw new Error('Quota')
      },
    }
    expect(recordFocus(cheio, foco())).toBe(true)
    vi.restoreAllMocks()
  })

  it('limpar remove os antigos e não cria a chave à toa', () => {
    clearOldFocuses(localStorage, AGORA)
    expect(localStorage.getItem('focos')).toBeNull()
    recordFocus(localStorage, foco('v', Date.parse('2024-01-01T00:00:00Z')))
    clearOldFocuses(localStorage, AGORA)
    expect(loadFocuses(localStorage)).toEqual([])
  })
})
