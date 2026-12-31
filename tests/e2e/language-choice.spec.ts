import { expect, test } from '@playwright/test'
import { appReady, withSavedTasks } from './helpers'
import type { Page } from '@playwright/test'

const html = (page: Page) => page.locator('html')
const seconds = async (page: Page) => {
  const [minutes, rest] = (await page.getByRole('timer').innerText()).split(':').map(Number)
  return minutes * 60 + rest
}
const saved = (page: Page) =>
  page.evaluate(() => {
    const { language: _, ...rest } = { ...localStorage }
    return rest
  })

async function choose(page: Page, menu: string, language: string) {
  await page.getByRole('button', { name: menu, exact: true }).click()
  await page.getByText(language, { exact: true }).click()
}

test.describe('em um aparelho em português', () => {
  test.use({ locale: 'pt-BR' })

  test('WEB-06.1: abre em português, e a escolha no menu vale mais que o aparelho', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Tarefas' })).toBeVisible()
    await expect(html(page)).toHaveAttribute('lang', 'pt-BR')
    expect(await page.evaluate(() => localStorage.getItem('language'))).toBeNull()
    await choose(page, 'Configurações', 'English')
    await expect(html(page)).toHaveAttribute('lang', 'en')
    await page.reload()
    await expect(page.getByRole('link', { name: 'Tasks' })).toBeVisible()
  })

  test('UC-06 e WEB-06.2: com um foco rodando, a tela muda sem recarregar, e o tempo continua', async ({ page }) => {
    await withSavedTasks(page, [{ id: 'a', title: 'Ler' }])
    await page.getByRole('link', { name: /^Ler/ }).click()
    await page.getByRole('button', { name: 'Começar', exact: true }).click()
    await page.getByRole('button', { name: 'Voltar', exact: true }).click()
    await page.evaluate(() => Object.assign(window, { sameVisit: true }))
    const before = await seconds(page)
    await choose(page, 'Configurações', 'English')
    await expect(page.getByRole('group', { name: 'Settings' })).toBeVisible()
    const after = await seconds(page)
    expect(after).toBeLessThanOrEqual(before)
    expect(after).toBeGreaterThan(before - 10)
    await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible()
    expect(await page.evaluate(() => 'sameVisit' in window)).toBe(true)
    await expect.poll(() => seconds(page)).toBeLessThan(after)
  })
})

test('WEB-06.4 e WEB-06.6: datas e textos mudam juntos, e os dados ficam iguais', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 23, 9))
  await withSavedTasks(page, [{ id: 'a', title: 'Read today', dueDate: '2026-12-30' }])
  await expect(page.getByText('Due Dec 30')).toBeVisible()
  const before = await saved(page)
  await choose(page, 'Settings', 'Português')
  await expect(page.getByText('Para 30 de dez')).toBeVisible()
  await expect(page.getByRole('link', { name: /^Read today/ })).toBeVisible()
  expect(await saved(page)).toEqual(before)
})

test('WEB-06.7: depois da primeira visita, o idioma muda sem internet', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await context.setOffline(true)
  await choose(page, 'Settings', 'Português')
  await expect(page.getByRole('link', { name: 'Tarefas' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Tarefas' })).toBeVisible()
})

test('se o arquivo do idioma não chega, o app continua como está, e o menu avisa', async ({ page, context }) => {
  await context.route('**/assets/pt-*.js', (route) => route.abort())
  await page.goto('/')
  await choose(page, 'Settings', 'Português')
  await expect(page.getByText('Could not change the language. Check your connection and try again.')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'English' })).toBeChecked()
  await expect(html(page)).toHaveAttribute('lang', 'en')
  expect(await page.evaluate(() => localStorage.getItem('language'))).toBeNull()
})

test('depois de o arquivo não chegar, tentar de novo com a internet de volta troca o idioma', async ({ browser }) => {
  // Sem o service worker, como na primeira visita
  const context = await browser.newContext({ serviceWorkers: 'block' })
  const page = await context.newPage()
  await page.route('**/assets/pt-*.js', (route) => route.abort())
  await page.goto('/')
  await choose(page, 'Settings', 'Português')
  await expect(page.getByText(/^Could not change the language/)).toBeVisible()
  await page.unrouteAll({ behavior: 'wait' })
  await page.getByText('Português', { exact: true }).click()
  await expect(page.getByRole('link', { name: 'Tarefas' })).toBeVisible()
  await expect(html(page)).toHaveAttribute('lang', 'pt-BR')
  await context.close()
})

test('a troca feita em uma aba aparece na outra', async ({ page, context }) => {
  await page.goto('/')
  const other = await context.newPage()
  await other.goto('/goals')
  await appReady(other)
  await choose(page, 'Settings', 'Português')
  await expect(other.getByRole('heading', { level: 1, name: 'Metas' })).toBeVisible()
  await expect(html(other)).toHaveAttribute('lang', 'pt-BR')
})
