import { expect, test } from '@playwright/test'
import { card, exportarCopia, importarCopia, lerDoNavegador } from './helpers'
import type { Page } from '@playwright/test'

const follow = async (page: Page, ...desmarcados: string[]) => {
  await page.goto('/review/path/concorrencia')
  await page.getByRole('button', { name: 'Follow this path' }).click()
  for (const name of desmarcados) await page.getByRole('checkbox', { name: name }).uncheck()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Concurrency in practice' })).toBeVisible()
}
const concept = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name })

test('TRILHA-01: estudar fora da ordem firma o conceito e mantém a sugestão no começo', async ({ page }) => {
  await page.goto('/review')
  await page.getByRole('link', { name: /^Concurrency in practice/ }).click()
  await expect(concept(page, 'Processos e threads')).toContainText('Suggested next')

  await page.getByRole('link', { name: /Falhas entre serviços/ }).click()
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Falhas entre serviços' })).toBeChecked()
  await page.getByRole('button', { name: 'Start' }).click()
  for (let doneCount = 0; doneCount < 6; doneCount += 1) {
    await expect(page.getByText(`${doneCount} of 6 done`)).toBeVisible()
    await page.getByRole('button', { name: 'Show answer' }).click()
    await page.getByRole('button', { name: 'I knew it' }).click()
  }
  await expect(page.getByText('6 of 6 right the first time')).toBeVisible()

  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page).toHaveURL(/\/review\/path\/concorrencia$/)
  await expect(concept(page, 'Falhas entre serviços')).toContainText('Solid')
  await expect(concept(page, 'Processos e threads')).toContainText('Suggested next')
  expect(Object.keys(await lerDoNavegador(page, 'cardReviews'))).toHaveLength(6)
})

test('a trilha abre pelo teclado, e um endereço errado volta para Review', async ({ page }) => {
  await page.goto('/review/path/concorrencia')
  await page.getByRole('link', { name: /Memória/ }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('radio', { name: 'Memória' })).toBeChecked()

  await page.goto('/review/path/outra')
  await expect(page).toHaveURL(/\/review$/)
})

test('TRILHA-02: seguir a trilha leva a etapa para Today, dela ao estudo, e a sugestão anda', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 29, 9, 0) })
  await follow(page, 'Processos e threads', 'Memória')
  await expect(page.getByText('0 of 4 steps')).toBeVisible()

  await page.goto('/')
  await expect(page.getByRole('region', { name: 'Today' }).getByRole('listitem')).toHaveCount(1)
  await expect(card(page, 'Concorrência')).toContainText('Concurrency in practice')
  await card(page, 'Concorrência').getByRole('link').click()
  await page.getByRole('button', { name: 'Study this topic' }).click()
  await expect(page.getByRole('radio', { name: 'Concorrência' })).toBeChecked()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(concept(page, 'Concorrência')).toContainText('Suggested next')

  await page.goto('/')
  await page.getByRole('button', { name: 'Done: Concorrência' }).click()
  await page.goto('/review/path/concorrencia')
  await expect(concept(page, 'Tarefas ao mesmo tempo')).toContainText('Suggested next')
  await page.getByRole('button', { name: 'Open goal' }).click()
  await expect(page.getByText('1 of 4 steps')).toBeVisible()
})

test('a cópia leva a trilha seguida para um navegador limpo', async ({ page, browser, baseURL }) => {
  await follow(page, 'Memória')
  const copy = await exportarCopia(page)
  const goals = await lerDoNavegador(page, 'goals')

  const other = await browser.newContext({ baseURL })
  const clean = await other.newPage()
  await importarCopia(clean, copy)
  expect(await lerDoNavegador(clean, 'goals')).toEqual(goals)
  await clean.goto('/review/path/concorrencia')
  await expect(clean.getByRole('button', { name: 'Open goal' })).toBeVisible()
  await other.close()
})

test('TRILHA-03: a linha "Builds on" leva à base, e some quando ela fica firme', async ({ page }) => {
  await page.goto('/review/sistemas')
  await page.getByText('Concorrência', { exact: true }).click()
  await expect(page.getByText(/^Builds on:/)).toHaveText('Builds on: Processos e threads')
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled()

  await page.getByRole('link', { name: 'Processos e threads' }).click()
  await expect(page.getByRole('radio', { name: 'Processos e threads' })).toBeChecked()
  await page.getByRole('button', { name: 'Start' }).click()
  for (let doneCount = 0; doneCount < 6; doneCount += 1) {
    await expect(page.getByText(`${doneCount} of 6 done`)).toBeVisible()
    await page.getByRole('button', { name: 'Show answer' }).click()
    await page.getByRole('button', { name: 'I knew it' }).click()
  }
  await page.getByRole('button', { name: 'New session' }).click()
  await page.getByRole('group', { name: 'Theme' }).getByText('Concorrência', { exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Concorrência' })).toBeChecked()
  await expect(page.getByText(/^Builds on:/)).toHaveCount(0)
})

test('TRILHA-03: quem erra a maior parte vê a base no fim da sessão', async ({ page }) => {
  await page.goto('/review/banco?concept=bd-transacoes&path=concorrencia')
  await page.getByRole('button', { name: 'Start' }).click()
  for (let turn = 0; turn < 12; turn += 1) {
    await page.getByRole('button', { name: 'Show answer' }).click()
    await page.getByRole('button', { name: turn < 6 ? 'I forgot' : 'I knew it' }).click()
  }
  await expect(page.getByText('0 of 6 right the first time')).toBeVisible()
  await page.getByRole('link', { name: 'Concorrência' }).click()
  await expect(page.getByRole('radio', { name: 'Concorrência' })).toBeChecked()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page).toHaveURL(/\/review\/path\/concorrencia$/)
})
