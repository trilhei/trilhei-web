import { expect, test, vi } from 'vitest'
import { watchVersion } from '@/pwa/update'

function fakeBrowser({ controller }: { controller: object | null }) {
  const worker = new EventTarget()
  const record = Object.assign(new EventTarget(), {
    installing: worker as EventTarget | null,
    waiting: null as EventTarget | null,
  })
  const container = { controller, register: () => Promise.resolve(record) }
  return {
    container: container as unknown as ServiceWorkerContainer,
    install() {
      Object.assign(record, { installing: null, waiting: worker })
      container.controller ??= {}
      worker.dispatchEvent(new Event('statechange'))
    },
  }
}

test('na primeira visita, terminar de instalar não vira aviso de versão nova', async () => {
  const { container, install } = fakeBrowser({ controller: null })
  const onNewVersion = vi.fn()
  watchVersion(container, onNewVersion)
  await Promise.resolve()
  install()
  expect(onNewVersion).not.toHaveBeenCalled()
})

test('com uma versão já instalada, a próxima vira aviso', async () => {
  const { container, install } = fakeBrowser({ controller: {} })
  const onNewVersion = vi.fn()
  watchVersion(container, onNewVersion)
  await Promise.resolve()
  install()
  expect(onNewVersion).toHaveBeenCalledOnce()
})
