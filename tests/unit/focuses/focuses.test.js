import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFocus, mergeFocuses, normalizeFocuses } from '@/focuses/focuses'
import { loadFocuses, clearOldFocuses, recordFocus } from '@/focuses/storage'

const AGORA = Date.parse('2026-12-23T12:00:00.000Z')
const focus = (taskId = 'a', instant = AGORA) => createFocus({ taskId, title: 'Tarefa', instant, minutes: 10 })

describe('focusSessions', () => {
  it('o id depende só da tarefa e do horário', () => {
    expect(focus()).toEqual({
      id: `a:${AGORA}`,
      taskId: 'a',
      title: 'Tarefa',
      at: '2026-12-23T12:00:00.000Z',
      minutes: 10,
    })
  })

  it('juntar não repete ids e devolve a mesma lista se nada mudou', () => {
    const list = [focus()]
    expect(mergeFocuses(list, [focus()])).toBe(list)
    expect(mergeFocuses(list, [focus('b'), focus('b')])).toEqual([focus(), focus('b')])
  })

  it('normalizar descarta só os registros inválidos', () => {
    const bom = focus()
    expect(
      normalizeFocuses([bom, null, 3, { ...bom, at: 'ontem' }, { ...bom, id: '' }, { ...bom, taskId: 7 }]),
    ).toEqual([bom])
    expect(normalizeFocuses({})).toEqual([])
  })

  it.each([undefined, null, 0, 7, '10', 600])('minutos %j, ausente ou fora das opções, valem 25', (minutes) => {
    expect(normalizeFocuses([{ ...focus(), minutes }])).toEqual([{ ...focus(), minutes: 25 }])
  })
})

describe('armazenamento dos focos', () => {
  beforeEach(() => localStorage.clear())

  it('registrar grava uma vez e diz se era novo', () => {
    expect(recordFocus(localStorage, focus())).toBe(true)
    expect(recordFocus(localStorage, focus())).toBe(false)
    expect(loadFocuses(localStorage)).toEqual([focus()])
  })

  it('texto ilegível vira lista vazia', () => {
    localStorage.setItem('focusSessions', '{x')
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
    expect(recordFocus(cheio, focus())).toBe(true)
    vi.restoreAllMocks()
  })

  it('limpar remove os antigos e não cria a chave à toa', () => {
    clearOldFocuses(localStorage, AGORA)
    expect(localStorage.getItem('focusSessions')).toBeNull()
    recordFocus(localStorage, focus('v', Date.parse('2024-01-01T00:00:00Z')))
    clearOldFocuses(localStorage, AGORA)
    expect(loadFocuses(localStorage)).toEqual([])
  })
})
