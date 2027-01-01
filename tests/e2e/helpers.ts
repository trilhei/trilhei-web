import { readFileSync } from 'node:fs'
import { expect } from '@playwright/test'
import { questionAbout } from '@/cards/question'
import type { Locator, Page } from '@playwright/test'
import type { Card, CardFormat } from '@/cards/model'
import type { Saved } from '../helpers/readSaved'
import type { Task } from '@/tasks/model'

const NETWORK_CARDS: Card[] = JSON.parse(
  readFileSync(new URL('../../src/cards/ready/redes.json', import.meta.url), 'utf8'),
)
const withoutBackticks = (text: string) => text.replaceAll('`', '')

async function boxOf(target: Locator) {
  const box = await target.boundingBox()
  if (box === null) throw new Error('The element is not on the screen')
  return box
}

// Os textos e as telas da revisão são baixados antes de a página aparecer, e o `page.goto` termina antes disso. Um teste
// que mede a página, ou que confere que algo não aparece, precisa esperar por ela, para não passar com a tela vazia
export const appReady = (page: Page) =>
  expect(page.locator('#root > .min-h-screen:not([aria-busy="true"])')).toBeAttached()

type SavedItems = Partial<Record<keyof Saved | 'theme', unknown>>

let seeds = 0

// Grava antes de o app iniciar na próxima abertura. O app também grava logo depois do `load`,
// e um teste que escrevia nesse momento às vezes perdia os dados no Safari
export async function saveForNextVisit(page: Page, items: SavedItems) {
  seeds += 1
  await page.addInitScript(
    ({ values, mark }) => {
      if (sessionStorage.getItem(mark) !== null) return
      sessionStorage.setItem(mark, 'done')
      for (const [key, value] of Object.entries(values)) localStorage.setItem(key, JSON.stringify(value))
    },
    { values: items, mark: `seed-${seeds}` },
  )
}

export async function withSavedTasks(page: Page, tasks: object[], others: SavedItems = {}) {
  await page.goto('/')
  await saveForNextVisit(page, { tasks, ...others })
  await page.reload()
  await appReady(page)
}

export const savedTasks = (page: Page): Promise<Task[]> =>
  page.evaluate(() => JSON.parse(localStorage.getItem('tasks')!))

export const card = (page: Page, title: string) => page.getByRole('listitem').filter({ hasText: title })

export async function remove(page: Page, title: string) {
  await card(page, title).getByRole('link').click()
  await page.getByRole('button', { name: 'Delete task' }).click()
}

export async function dragWithMouse(page: Page, handle: Locator, destination: Locator) {
  await destination.scrollIntoViewIfNeeded()
  await handle.scrollIntoViewIfNeeded()
  const fromBox = await boxOf(handle)
  const toBox = await boxOf(destination)
  await page.mouse.move(fromBox.x + fromBox.width / 2, fromBox.y + fromBox.height / 2)
  await page.mouse.down()
  const direction = toBox.y < fromBox.y ? -1 : 1
  await page.mouse.move(fromBox.x + fromBox.width / 2, fromBox.y + fromBox.height / 2 + 10 * direction, { steps: 5 })
  await page.mouse.move(toBox.x + toBox.width / 2, toBox.y + toBox.height / 2, { steps: 15 })
  await page.mouse.up()
}

export async function pickUp(page: Page, title: string) {
  const handle = page.getByRole('button', { name: `Drag: ${title}` })
  await handle.scrollIntoViewIfNeeded()
  const { x, y, width, height } = await boxOf(handle)
  await page.mouse.move(x + width / 2, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(x + width / 2, y + height / 2 + 8, { steps: 4 })
}

export async function moveTo(page: Page, destination: Locator, fraction = 0.5) {
  const { x, y, width, height } = await boxOf(destination)
  await page.mouse.move(x + width / 2, y + height * fraction, { steps: 15 })
}

export async function dragWithTouch(page: Page, handle: Locator, destination: Locator, { holdMs = 350 } = {}) {
  await destination.scrollIntoViewIfNeeded()
  await handle.scrollIntoViewIfNeeded()
  const fromBox = await boxOf(handle)
  const toBox = await boxOf(destination)
  const start = { x: fromBox.x + fromBox.width / 2, y: fromBox.y + fromBox.height / 2 }
  const end = { x: toBox.x + toBox.width / 2, y: toBox.y + toBox.height / 2 }
  const target = (await handle.elementHandle())!

  const play = (type: string, dot: { x: number; y: number }) =>
    page.evaluate(
      ({ el, type, x, y }: { el: Element; type: string; x: number; y: number }) => {
        // O Safari do Linux não deixa criar um Touch, então as listas entram prontas no evento
        const touch = { identifier: 1, target: el, clientX: x, clientY: y }
        const active = type === 'touchend' ? [] : [touch]
        const touchEvent = new TouchEvent(type, { bubbles: true, cancelable: true })
        for (const [list, value] of Object.entries({
          touches: active,
          targetTouches: active,
          changedTouches: [touch],
        })) {
          Object.defineProperty(touchEvent, list, { value })
        }
        el.dispatchEvent(touchEvent)
      },
      { el: target, type, ...dot },
    )

  await play('touchstart', start)
  await page.waitForTimeout(holdMs)
  const stepCount = 12
  for (let i = 1; i <= stepCount; i += 1) {
    await play('touchmove', {
      x: start.x + ((end.x - start.x) * i) / stepCount,
      y: start.y + ((end.y - start.y) * i) / stepCount,
    })
  }
  await play('touchend', end)
}

export async function prepareReview(page: Page, { theme = '', format }: { theme?: string; format: CardFormat }) {
  await page.goto('/review')
  await saveForNextVisit(page, { reviewPreferences: { format } })
  await page.goto('/review/redes')
  await page
    .getByRole('group', { name: 'Theme' })
    .getByText(theme || 'All themes', { exact: true })
    .click()
  return NETWORK_CARDS.filter((card: Card) => theme === '' || card.theme === theme).length
}

export async function cardOnScreen(page: Page) {
  const onScreen = await page.getByRole('heading', { level: 2 }).textContent()
  const sameText = (text?: string) => text !== undefined && withoutBackticks(text) === onScreen
  return NETWORK_CARDS.find(
    ({ question, options }) =>
      sameText(question) || options.some(({ statement }) => statement && sameText(questionAbout(statement))),
  )!
}

export async function rightAnswer(page: Page, format: CardFormat) {
  if (format === 'flashcards') return page.getByRole('button', { name: 'I knew it' })
  const { text, statement } = (await cardOnScreen(page))!.options.find(({ correct }: { correct: boolean }) => correct)!
  if (format === 'multiple-choice') return page.getByRole('button', { name: withoutBackticks(text), exact: true })
  const trueOne =
    (await page.getByRole('heading', { level: 2 }).textContent()) === withoutBackticks(questionAbout(statement))
  return page.getByRole('button', { name: trueOne ? 'True' : 'False', exact: true })
}

export async function saveInBrowser(page: Page, data: SavedItems) {
  await page.goto('/')
  await saveForNextVisit(page, data)
  await page.reload()
}

export const readFromBrowser = <K extends keyof Saved>(page: Page, key: K): Promise<Saved[K]> =>
  page.evaluate((name) => JSON.parse(localStorage.getItem(name) ?? 'null'), key as string)

export async function exportBackup(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).click()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export' }).click()
  return readFileSync(await (await downloading).path())
}

export async function mergeBackup(page: Page, buffer: Buffer) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByLabel('Import').setInputFiles({ name: 'copia.json', mimeType: 'application/json', buffer })
  await page.getByRole('button', { name: 'Merge' }).click()
  await expect(page.getByText('Backup imported.')).toBeVisible()
}
