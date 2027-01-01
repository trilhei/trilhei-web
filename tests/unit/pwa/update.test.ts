import { expect, test, vi } from 'vitest'
import { registerServiceWorker } from '@/pwa/update'

async function registered(update = vi.fn(() => Promise.resolve())) {
  const page = Object.assign(new EventTarget(), { visibilityState: 'visible' })
  const register = vi.fn(() => Promise.resolve({ update }))
  registerServiceWorker({ register } as unknown as ServiceWorkerContainer, page as unknown as Document)
  await Promise.resolve()
  return { page, register, update }
}

test('ao voltar para a frente, procura uma versão nova', async () => {
  const { page, register, update } = await registered()
  expect(register).toHaveBeenCalledWith('/sw.js')
  expect(update).not.toHaveBeenCalled()
  page.dispatchEvent(new Event('visibilitychange'))
  expect(update).toHaveBeenCalledOnce()
})

test('ao sair da frente, não procura', async () => {
  const { page, update } = await registered()
  page.visibilityState = 'hidden'
  page.dispatchEvent(new Event('visibilitychange'))
  expect(update).not.toHaveBeenCalled()
})
