import { expect, test } from '@playwright/test'
import {
  cardOnScreen,
  withSavedTasks,
  exportBackup,
  mergeBackup,
  readFromBrowser,
  prepareReview,
  rightAnswer,
  savedTasks,
} from './helpers'
import type { Page } from '@playwright/test'
import type { Response } from '@playwright/test'

const isCardsFile = (body: string) => body.includes('redes-roteador-olha')
const savedReviews = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('cardReviews')!))

for (const format of ['flashcards', 'multiple-choice', 'true-false'] as const) {
  test(`CU-01: uma sessão inteira só com o teclado, em ${format}`, async ({ page }) => {
    const violations: unknown[] = []
    page.on('console', (notice) => notice.text().includes('Content Security Policy') && violations.push(notice.text()))
    await withSavedTasks(page, [{ id: 'a', title: 'Read' }])
    const total = await prepareReview(page, { theme: 'DNS', format })

    await page.getByRole('button', { name: 'Start' }).focus()
    await page.keyboard.press('Enter')
    for (let doneCount = 0; doneCount < total; doneCount += 1) {
      await expect(page.getByText(`${doneCount} of ${total} done`)).toBeVisible()
      await expect(page.getByRole('heading', { level: 2 })).toBeFocused()
      if (format === 'flashcards') {
        await page.keyboard.press('Tab')
        await page.keyboard.press('Enter')
        await expect(page.getByTestId('resposta')).toBeVisible()
      }
      const target = await rightAnswer(page, format)
      for (let i = 0; i < 12 && !(await target.evaluate((el: Element) => el === document.activeElement)); i += 1) {
        await page.keyboard.press('Tab')
      }
      await expect(target).toBeFocused()
      await page.keyboard.press('Enter')
      if (format !== 'flashcards') {
        await expect(page.getByRole('status', { name: 'Result' })).toContainText('Correct')
        await expect(page.getByRole('list', { name: 'Why' }).getByRole('listitem')).toHaveCount(
          format === 'multiple-choice' ? 4 : 0,
        )
        await expect(page.getByRole('button', { name: 'Next' })).toBeFocused()
        await page.keyboard.press('Enter')
      }
    }
    await expect(page.getByRole('heading', { name: 'Session complete' })).toBeFocused()
    await expect(page.getByText(`${total} of ${total} right the first time`)).toBeVisible()
    expect(Object.keys(await savedReviews(page))).toHaveLength(total)
    expect((await savedTasks(page)).map(({ title }: { title: string }) => title)).toEqual(['Read'])
    expect(violations).toEqual([])
  })
}

test('CU-01: sair no meio mantém o que foi respondido, também depois de recarregar', async ({ page }) => {
  await prepareReview(page, { format: 'multiple-choice' })
  await page.getByRole('button', { name: 'Start' }).click()
  const { id } = await cardOnScreen(page)
  await (await rightAnswer(page, 'multiple-choice')).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Multiple choice' })).toBeChecked()
  expect(await savedReviews(page)).toMatchObject({ [id]: { stage: 1, reviews: 1, misses: 0 } })
})

test('CU-01: do app aberto à primeira pergunta em até 4 toques, e o voltar do navegador leva ao catálogo', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Review', exact: true }).click()
  await page.getByRole('link', { name: /^Networks/ }).click()
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByText('0 of 10 done')).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\/review$/)
  await expect(page.getByRole('link', { name: /^All topics/ })).toBeVisible()
})

test('com o tempo ligado, 15 segundos sem resposta mostram a explicação sem contar erro', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 23, 9, 0) })
  await prepareReview(page, { format: 'true-false' })
  await page.getByText('On', { exact: true }).click()
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByText('15 s')).toBeVisible()
  const { id } = await cardOnScreen(page)
  const dueRecord = { stage: 4, dueDate: '2026-12-23', lastDate: '2026-11-23', reviews: 5, misses: 1 }
  await page.evaluate((cardReviews) => localStorage.setItem('cardReviews', JSON.stringify(cardReviews)), {
    [id]: dueRecord,
  })
  await page.clock.runFor(14_000)
  await expect(page.getByRole('button', { name: 'True', exact: true })).toBeVisible()
  await page.clock.runFor(1500)
  await expect(page.getByRole('status', { name: 'Result' })).toContainText('Time is up')
  await expect(page.getByRole('link', { name: /^Source/ })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Why' })).toHaveCount(0)
  expect(await savedReviews(page)).toEqual({ [id]: { ...dueRecord, dueDate: '2026-12-24', lastDate: '2026-12-23' } })
})

test('o histórico de respostas vai na cópia e volta em um navegador limpo, sem repetir', async ({
  page,
  browser,
  baseURL,
}) => {
  const total = await prepareReview(page, { theme: 'DNS', format: 'multiple-choice' })
  await page.getByRole('button', { name: 'Start' }).click()
  for (let doneCount = 0; doneCount < total; doneCount += 1) {
    await expect(page.getByText(`${doneCount} of ${total} done`)).toBeVisible()
    await (await rightAnswer(page, 'multiple-choice')).click()
    await page.getByRole('button', { name: 'Next' }).click()
  }
  const reviewAnswers = await readFromBrowser(page, 'reviewAnswers')
  expect(reviewAnswers).toHaveLength(total)
  expect(reviewAnswers[0]).toMatchObject({
    correct: true,
    format: 'multiple-choice',
    days: null,
    ms: expect.any(Number),
  })

  const copy = await exportBackup(page)
  const other = await browser.newContext({ baseURL })
  const clean = await other.newPage()
  await mergeBackup(clean, copy)
  await mergeBackup(clean, copy)
  expect(await readFromBrowser(clean, 'reviewAnswers')).toEqual(reviewAnswers)
  await other.close()
})

test('depois da primeira visita, a revisão abre sem internet', async ({ page, context }) => {
  await page.goto('/')
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)
  await page.goto('/review')
  await expect(page.getByText('665 cards', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: /^Networks/ }).click()
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByText('0 of 10 done')).toBeVisible()
})

test.describe('sem o service worker, que guarda tudo para uso offline', () => {
  test.use({ serviceWorkers: 'block' })

  test('a lista de tarefas não baixa os cartões, e só a revisão os pede', async ({ page }) => {
    const reviewAnswers: Response[] = []
    page.on('response', (answer) => answer.url().endsWith('.js') && reviewAnswers.push(answer))
    const withCards = async () => (await Promise.all(reviewAnswers.map((r) => r.text()))).filter(isCardsFile).length
    await page.goto('/', { waitUntil: 'networkidle' })
    expect(reviewAnswers.length).toBeGreaterThan(0)
    expect(await withCards()).toBe(0)
    await page.getByRole('link', { name: 'Review', exact: true }).click()
    await expect(page.getByText('665 cards', { exact: true })).toBeVisible()
    expect(await withCards()).toBeGreaterThan(0)
  })

  test('se os cartões não chegam, "Try again" busca de novo', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    // A tela chega, e só os cartões falham
    await page.route('**/*.js', async (address) => {
      const answer = await address.fetch()
      if (isCardsFile(await answer.text())) await address.abort()
      else await address.fulfill({ response: answer })
    })
    await page.getByRole('link', { name: 'Review', exact: true }).click()
    await expect(page.getByText('Could not load the cards.')).toBeVisible()
    await page.unrouteAll({ behavior: 'wait' })
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByText('665 cards', { exact: true })).toBeVisible()
  })

  test('se a tela da revisão não chega, "Try again" a busca de novo', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    await page.route('**/*.js', (address) => address.abort())
    await page.getByRole('link', { name: 'Review', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText('The app could not load.')
    await page.unroute('**/*.js')
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByText('665 cards', { exact: true })).toBeVisible()
  })
})
