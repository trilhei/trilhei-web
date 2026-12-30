import { readFileSync } from 'node:fs'
import { expect } from '@playwright/test'

const REDES = JSON.parse(readFileSync(new URL('../../src/cards/ready/redes.json', import.meta.url), 'utf8'))
const semCrases = (texto) => texto.replaceAll('`', '')

export async function comTarefas(page, tasks) {
  await page.goto('/')
  await page.evaluate((list) => localStorage.setItem('tasks', JSON.stringify(list)), tasks)
  await page.reload()
}

export const tarefasSalvas = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('tasks')))

export const cartao = (page, titulo) => page.getByRole('listitem').filter({ hasText: titulo })

export async function remove(page, titulo) {
  await cartao(page, titulo).getByRole('link').click()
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

export async function pegar(page, titulo) {
  const alca = page.getByRole('button', { name: `Drag: ${titulo}` })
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

  const play = (tipo, dot) =>
    page.evaluate(
      ({ el, tipo, x, y }) => {
        // O Safari do Linux não deixa criar um Touch, então as listas entram prontas no evento
        const touch = { identifier: 1, target: el, clientX: x, clientY: y }
        const ativos = tipo === 'touchend' ? [] : [touch]
        const touchEvent = new TouchEvent(tipo, { bubbles: true, cancelable: true })
        for (const [list, value] of Object.entries({
          touches: ativos,
          targetTouches: ativos,
          changedTouches: [touch],
        })) {
          Object.defineProperty(touchEvent, list, { value })
        }
        el.dispatchEvent(touchEvent)
      },
      { el: target, tipo, ...dot },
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

export async function prepararRevisao(page, { tema = '', formato }) {
  await page.goto('/review')
  await page.evaluate((value) => localStorage.setItem('revisao_preferencias', JSON.stringify(value)), { formato })
  await page.goto('/review/redes')
  await page
    .getByRole('group', { name: 'Theme' })
    .getByText(tema || 'All themes', { exact: true })
    .click()
  return REDES.filter((cartao) => tema === '' || cartao.tema === tema).length
}

export async function cartaoDaTela(page) {
  const onScreen = await page.getByRole('heading', { level: 2 }).textContent()
  const igual = (texto) => texto !== undefined && semCrases(texto) === onScreen
  return REDES.find(
    ({ pergunta, alternativas }) => igual(pergunta) || alternativas.some(({ afirmacao }) => igual(afirmacao)),
  )
}

export async function respostaCerta(page, formato) {
  if (formato === 'flashcards') return page.getByRole('button', { name: 'I knew it' })
  const { texto, afirmacao } = (await cartaoDaTela(page)).alternativas.find(({ certa }) => certa)
  if (formato === 'alternativas') return page.getByRole('button', { name: semCrases(texto), exact: true })
  const trueOne = (await page.getByRole('heading', { level: 2 }).textContent()) === semCrases(afirmacao)
  return page.getByRole('button', { name: trueOne ? 'True' : 'False', exact: true })
}

export async function salvarNoNavegador(page, data) {
  await page.goto('/')
  await page.evaluate((items) => {
    for (const [key, value] of Object.entries(items)) localStorage.setItem(key, JSON.stringify(value))
  }, data)
}

export const lerDoNavegador = (page, key) => page.evaluate((nome) => JSON.parse(localStorage.getItem(nome)), key)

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
