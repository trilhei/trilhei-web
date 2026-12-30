import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { aplicarVersao } from '@/pwa/atualizacao'

it('the message that applies a new version is the one the service worker waits for', () => {
  const postMessage = vi.fn()
  aplicarVersao({ addEventListener: () => {} }, { waiting: { postMessage } }, () => {})
  const [message] = postMessage.mock.calls[0]
  expect(readFileSync('pwa/sw.js', 'utf8')).toContain(`.data === '${message}'`)
})
