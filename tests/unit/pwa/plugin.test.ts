import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildServiceWorker } from '../../../pwa/plugin'

const MODELO = "const V = '__VERSION__'\nconst A = __FILES__"
const arquivos = [
  { path: 'index.html', content: 'oi' },
  { path: 'assets/a.js', content: '1' },
  { path: 'sw.js', content: 'velho' },
]
const version = (text: string) => text.match(/V = '(\w+)'/)![1]

describe('buildServiceWorker', () => {
  it('lista os arquivos do build, com a página inicial em / e sem o próprio sw.js', () => {
    expect(buildServiceWorker(MODELO, arquivos)).toContain('const A = ["/assets/a.js","/"]')
  })

  it('a versão muda quando um arquivo muda, e só nesse caso', () => {
    const base = version(buildServiceWorker(MODELO, arquivos))
    expect(version(buildServiceWorker(MODELO, arquivos.toReversed()))).toBe(base)
    const mudado = arquivos.map((a) => (a.path === 'index.html' ? { ...a, content: 'olá' } : a))
    expect(version(buildServiceWorker(MODELO, mudado))).not.toBe(base)
  })
})

it('o manifesto aponta só para ícones que existem', () => {
  const manifesto = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))
  expect(manifesto).toMatchObject({ name: 'Task Manager', display: 'standalone', start_url: '/' })
  expect(manifesto.icons.map(({ sizes }: { sizes: string }) => sizes)).toEqual(['192x192', '512x512', '512x512'])
  for (const { src } of manifesto.icons) expect(existsSync(`public${src}`)).toBe(true)
})
