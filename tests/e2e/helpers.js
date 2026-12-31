import { readFileSync } from 'node:fs'
import { expect } from '@playwright/test'

const REDES = JSON.parse(readFileSync(new URL('../../src/cards/ready/redes.json', import.meta.url), 'utf8'))
const semCrases = (text) => text.replaceAll('`', '')

export async function comTarefas(page, tasks) {
  await page.goto('/')
  await page.evaluate((list) => localStorage.setItem('tasks', JSON.stringify(list)), tasks)
  await page.reload()
}

export const tarefasSalvas = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('tasks')))

export const card = (page, title) => page.getByRole('listitem').filter({ hasText: title })

export async function remove(page, title) {
  await card(page, title).getByRole('link').click()
  await page.getByRole('button', { name: 'Delete task' }).click()
}

export async function arrastarComMouse(page, alca, destination) {
  await destination.scrollIntoViewIfNeeded()
  await alca.scrollIntoViewIfNeeded()
  const from = await alca.boundingBox()
  const para = await destination.boundingBox()
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  const direction = para.y < from.y ? -1 : 1
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2 + 10 * direction, { steps: 5 })
  await page.mouse.move(para.x + para.width / 2, para.y + para.height / 2, { steps: 15 })
  await page.mouse.up()
}

export async function pegar(page, title) {
  const alca = page.getByRole('button', { name: `Drag: ${title}` })
  await alca.scrollIntoViewIfNeeded()
  const { x, y, width, height } = await alca.boundingBox()
  await page.mouse.move(x + width / 2, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(x + width / 2, y + height / 2 + 8, { steps: 4 })
}

export async function levarAte(page, destination, fracao = 0.5) {
  const { x, y, width, height } = await destination.boundingBox()
  await page.mouse.move(x + width / 2, y + height * fracao, { steps: 15 })
}

export async function arrastarComToque(page, alca, destination, { segurarMs = 350 } = {}) {
  await destination.scrollIntoViewIfNeeded()
  await alca.scrollIntoViewIfNeeded()
  const from = await alca.boundingBox()
  const para = await destination.boundingBox()
  const start = { x: from.x + from.width / 2, y: from.y + from.height / 2 }
  const end = { x: para.x + para.width / 2, y: para.y + para.height / 2 }
  const target = await alca.elementHandle()

  const play = (type, dot) =>
    page.evaluate(
      ({ el, type, x, y }) => {
        // O Safari do Linux não deixa criar um Touch, então as listas entram prontas no evento
        const touch = { identifier: 1, target: el, clientX: x, clientY: y }
        const ativos = type === 'touchend' ? [] : [touch]
        const touchEvent = new TouchEvent(type, { bubbles: true, cancelable: true })
        for (const [list, value] of Object.entries({
          touches: ativos,
          targetTouches: ativos,
          changedTouches: [touch],
        })) {
          Object.defineProperty(touchEvent, list, { value })
        }
        el.dispatchEvent(touchEvent)
      },
      { el: target, type, ...dot },
    )

  await play('touchstart', start)
  await page.waitForTimeout(segurarMs)
  const passos = 12
  for (let i = 1; i <= passos; i += 1) {
    await play('touchmove', {
      x: start.x + ((end.x - start.x) * i) / passos,
      y: start.y + ((end.y - start.y) * i) / passos,
    })
  }
  await play('touchend', end)
}

export async function prepararRevisao(page, { theme = '', format }) {
  await page.goto('/review')
  await page.evaluate((value) => localStorage.setItem('reviewPreferences', JSON.stringify(value)), { format })
  await page.goto('/review/redes')
  await page
    .getByRole('group', { name: 'Theme' })
    .getByText(theme || 'All themes', { exact: true })
    .click()
  return REDES.filter((card) => theme === '' || card.theme === theme).length
}

export async function cartaoDaTela(page) {
  const onScreen = await page.getByRole('heading', { level: 2 }).textContent()
  const igual = (text) => text !== undefined && semCrases(text) === onScreen
  return REDES.find(({ question, options }) => igual(question) || options.some(({ statement }) => igual(statement)))
}

export async function respostaCerta(page, format) {
  if (format === 'flashcards') return page.getByRole('button', { name: 'I knew it' })
  const { text, statement } = (await cartaoDaTela(page)).options.find(({ correct }) => correct)
  if (format === 'multiple-choice') return page.getByRole('button', { name: semCrases(text), exact: true })
  const trueOne = (await page.getByRole('heading', { level: 2 }).textContent()) === semCrases(statement)
  return page.getByRole('button', { name: trueOne ? 'True' : 'False', exact: true })
}

export async function salvarNoNavegador(page, data) {
  await page.goto('/')
  await page.evaluate((items) => {
    for (const [key, value] of Object.entries(items)) localStorage.setItem(key, JSON.stringify(value))
  }, data)
}

export const lerDoNavegador = (page, key) => page.evaluate((name) => JSON.parse(localStorage.getItem(name)), key)

export async function exportarCopia(page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).click()
  const baixando = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export' }).click()
  return readFileSync(await (await baixando).path())
}

export async function importarCopia(page, buffer) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByLabel('Import').setInputFiles({ name: 'copia.json', mimeType: 'application/json', buffer })
  await page.getByRole('button', { name: 'Merge' }).click()
  await expect(page.getByText('Backup imported.')).toBeVisible()
}
