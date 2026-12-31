import { expect, test, vi } from 'vitest'
import { vigiarVersao } from '@/pwa/atualizacao'

function navegador({ controlador }) {
  const instalando = new EventTarget()
  const registro = Object.assign(new EventTarget(), { installing: instalando, waiting: null })
  const container = { controller: controlador, register: () => Promise.resolve(registro) }
  return {
    container,
    instalar() {
      Object.assign(registro, { installing: null, waiting: instalando })
      container.controller ??= {}
      instalando.dispatchEvent(new Event('statechange'))
    },
  }
}

test('na primeira visita, terminar de instalar não vira aviso de versão nova', async () => {
  const { container, instalar } = navegador({ controlador: null })
  const aoHaverNova = vi.fn()
  vigiarVersao(container, aoHaverNova)
  await Promise.resolve()
  instalar()
  expect(aoHaverNova).not.toHaveBeenCalled()
})

test('com uma versão já instalada, a próxima vira aviso', async () => {
  const { container, instalar } = navegador({ controlador: {} })
  const aoHaverNova = vi.fn()
  vigiarVersao(container, aoHaverNova)
  await Promise.resolve()
  instalar()
  expect(aoHaverNova).toHaveBeenCalledOnce()
})
