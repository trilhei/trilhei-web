import { expect, test } from '@playwright/test'
import { appReady, exportBackup, mergeBackup, readFromBrowser, saveInBrowser } from './helpers'
import type { Page } from '@playwright/test'

// Os testes seguem as histórias da especificação 15
const TODAY = '2026-12-30'
const PORT = 'fill-docker-run-port'
const FOLLOW = 'fill-docker-logs-follow'
const record = (stage = 1) => ({ stage, dueDate: TODAY, lastDate: '2026-12-20', reviews: 1, misses: 0 })
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const reviewOf = async (page: Page, id: string) => (await readFromBrowser(page, 'cardReviews'))[id]

test.beforeEach(({ context }) => context.clock.install({ time: new Date(2026, 11, 30, 9, 0) }))

test('UC-01: começar Git com peças, e encontrar o que faltou no dia certo', async ({ page }) => {
  await page.goto('/review/git')
  await page.getByText('Fill in the blank', { exact: true }).click()
  await expect(page.getByRole('group', { name: 'Level' })).toHaveCount(0)
  await press(page, 'Start')
  await expect(page.getByText('0 of 10 done')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Pieces' })).toBeVisible()
  await press(page, 'Show answer')
  await expect(page.getByRole('button', { name: 'Next' })).toBeFocused()
  await press(page, 'End session')
  await page.goto('/')
  await appReady(page)
  await expect(page.getByRole('region', { name: 'Today' })).toHaveCount(0)
  await page.clock.fastForward('24:00:00')
  await page.reload()
  await page.getByRole('link', { name: 'Fill in 1 blank' }).click()
  await expect(page.getByText('0 of 1 done')).toBeVisible()
})

test('UC-02 e LACUNA-02: digitar só com o teclado, e a linha de Today some no fim', async ({ page }) => {
  await saveInBrowser(page, { cardReviews: { [PORT]: record(2) } })
  await page.goto('/')
  await page.getByRole('link', { name: 'Fill in 1 blank' }).click()
  await expect(page.getByRole('textbox', { name: 'Missing part' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toHaveText('Type the missing part first')
  await page.keyboard.type('--publish 8080:80')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status', { name: 'Result' })).toHaveText('Correct')
  await page.keyboard.press('Enter')
  await expect(page.getByText('1 of 1 right the first time')).toBeVisible()
  expect(await reviewOf(page, PORT)).toMatchObject({ stage: 3, dueDate: '2027-01-14' })
  await press(page, 'Back to tasks')
  await expect(page.getByRole('link', { name: /^Fill in/ })).toHaveCount(0)
})

test('UC-03: fechar antes de decidir não grava nada, e o exercício continua vencido', async ({ page }) => {
  await saveInBrowser(page, { cardReviews: { [FOLLOW]: record(2) } })
  await page.goto('/review/blanks')
  await page.getByRole('textbox', { name: 'Missing part' }).fill('-a')
  await press(page, 'Check')
  await expect(page.getByRole('button', { name: 'I missed it' })).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Fill in 1 blank' })).toBeVisible()
  expect(await reviewOf(page, FOLLOW)).toEqual(record(2))
})

test('LACUNA-03.8: a cópia exportada devolve as datas e as respostas', async ({ page }) => {
  await saveInBrowser(page, { cardReviews: { [PORT]: record(2), [FOLLOW]: record() } })
  await page.goto('/review/blanks')
  await press(page, 'Show answer')
  const before = await readFromBrowser(page, 'cardReviews')
  const copy = await exportBackup(page)
  await page.evaluate(() => localStorage.clear())
  await mergeBackup(page, copy)
  expect(await readFromBrowser(page, 'cardReviews')).toEqual(before)
  expect(await readFromBrowser(page, 'reviewAnswers')).toMatchObject([{ format: 'fill-blank', correct: false }])
})
