import { expect, test } from '@playwright/test'
import { withSavedTasks } from './helpers'
import type { Page } from '@playwright/test'

const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
const phoneBar = (page: Page) => page.locator('meta[name="theme-color"]').getAttribute('content')

test('escolher um tema muda as cores na hora e vale ao recarregar', async ({ page }) => {
  await withSavedTasks(page, [{ id: 'a', title: 'Read' }])
  expect(await background(page)).toBe('rgb(233, 237, 244)')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByText('Dracula', { exact: true }).click()
  expect(await background(page)).toBe('rgb(40, 42, 54)')
  expect(await phoneBar(page)).toBe('rgb(40, 42, 54)')
  await page.reload()
  await expect(page.getByRole('link', { name: 'Read' })).toBeVisible()
  expect(await background(page)).toBe('rgb(40, 42, 54)')
})

test('no tema escuro, os campos ficam na cor do cartão, sem o cinza do navegador', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('theme', '"dark"'))
  await page.goto('/')
  expect(await page.getByLabel('Task title').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    'rgba(0, 0, 0, 0)',
  )
})

test('pelo teclado, as setas trocam o tema', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('radio', { name: 'Gray' })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('o tema salvo já vale antes de o app carregar, sem piscar nas cores padrão', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('theme', '"dark"'))
  // Sem o pacote principal, só o script do começo da página pode ter aplicado o tema
  await page.context().route('**/assets/index-*.js', (address) => address.abort())
  await page.evaluate(async () => {
    for (const record of await navigator.serviceWorker.getRegistrations()) await record.unregister()
  })
  await page.reload()
  await expect(page.locator('#root')).toBeEmpty()
  expect(await background(page)).toBe('rgb(15, 20, 29)')
})
