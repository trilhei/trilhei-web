import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

type Rule = { source: string; headers: { key: string; value: string }[] }

const config: { headers: Rule[]; rewrites: { source: string; destination: string }[] } = JSON.parse(
  readFileSync(resolve(process.cwd(), 'vercel.json'), 'utf8'),
)

const globalHeaders = () => config.headers.find((rule) => rule.source === '/(.*)')!.headers

const headerOf = (name: string) => globalHeaders().find((h) => h.key.toLowerCase() === name.toLowerCase())?.value ?? ''

const directives = () =>
  Object.fromEntries(
    headerOf('Content-Security-Policy')
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const [name, ...storedValues] = d.split(/\s+/)
        return [name, storedValues]
      }),
  )

describe('vercel.json', () => {
  it('serve o index.html para qualquer caminho (fallback de SPA)', () => {
    expect(config.rewrites).toContainEqual({ source: '/(.*)', destination: '/index.html' })
  })

  it('a CSP permite scripts só da própria origem', () => {
    expect(directives()['script-src']).toEqual(["'self'"])
    expect(directives()['default-src']).toEqual(["'self'"])
  })

  it('a CSP bloqueia o carregamento em iframes de outros sites', () => {
    expect(directives()['frame-ancestors']).toEqual(["'none'"])
  })

  it('a CSP só permite conexões com a própria origem e bloqueia plugins', () => {
    expect(directives()['connect-src']).toEqual(["'self'"])
    expect(directives()['object-src']).toEqual(["'none'"])
  })

  it('a CSP não libera estilos nem scripts inline', () => {
    expect(headerOf('Content-Security-Policy')).not.toContain('unsafe-inline')
  })

  it('envia X-Content-Type-Options: nosniff', () => {
    expect(headerOf('X-Content-Type-Options')).toBe('nosniff')
  })

  it('envia Referrer-Policy: no-referrer', () => {
    expect(headerOf('Referrer-Policy')).toBe('no-referrer')
  })

  it('WEB-01.7: pede aos buscadores que não listem o endereço de teste', () => {
    expect(headerOf('X-Robots-Tag')).toBe('noindex')
  })

  it('o service worker é sempre revalidado, para ninguém ficar preso em versão antiga', () => {
    const rule = config.headers.find(({ source }) => source === '/sw.js')!
    expect(rule.headers).toContainEqual({ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' })
  })
})
