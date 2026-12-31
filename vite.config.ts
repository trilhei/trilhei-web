import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { serviceWorker } from './pwa/plugin.ts'

type HeaderRule = { source: string; headers: { key: string; value: string }[] }

// The local preview answers with the same security headers as the published site
const vercel: { headers: HeaderRule[] } = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'))
const allPages = vercel.headers.find((rule) => rule.source === '/(.*)')
const securityHeaders = Object.fromEntries((allPages?.headers ?? []).map(({ key, value }) => [key, value]))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), serviceWorker()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  preview: {
    headers: securityHeaders,
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['./tests/setup.ts'],
  },
})
