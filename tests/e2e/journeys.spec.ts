import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { card, withSavedTasks, savedTasks } from './helpers'
import type { Page } from '@playwright/test'
import type { Locator } from '@playwright/test'
import type { Task } from '@/tasks/model'

const section = (page: Page, name: string) => page.getByRole('region', { name })
const panel = (page: Page) => page.getByRole('complementary', { name: 'In progress' })
const buttonOf = (inside: Page | Locator, name: string) => inside.getByRole('button', { name, exact: true })
const MORNING = new Date(2026, 11, 23, 9, 0)

async function startFocus(page: Page, title: string) {
  await card(page, title).getByRole('link').click()
  await buttonOf(page, 'Start').click()
  await buttonOf(page, 'Back').click()
}

test('UC-01: do app aberto ao timer rodando em até 5 cliques, com as vencidas já em Hoje', async ({ page }) => {
  await page.clock.install({ time: MORNING })
  await withSavedTasks(page, [
    { id: 'a', title: 'Estudar', priority: 'high', subtasks: [{ id: '1', title: 'Ler o capítulo' }] },
    { id: 'b', title: 'Pagar conta', dueDate: '2026-12-22' },
    { id: 'c', title: 'Enviar proposta', dueDate: '2026-12-23' },
  ])
  await expect(section(page, 'Today').getByRole('listitem')).toHaveCount(2)
  await expect(card(page, 'Pagar conta')).toContainText('Overdue')

  await page.evaluate(() => {
    window.__clicks = 0
    document.addEventListener('click', () => (window.__clicks += 1), true)
  })
  await card(page, 'Estudar').getByRole('button', { name: 'Do today' }).click()
  await startFocus(page, 'Estudar')
  await expect(panel(page).getByRole('heading', { name: 'Ler o capítulo' })).toBeVisible()
  await expect(buttonOf(panel(page), 'Pause')).toBeVisible()
  expect(await page.evaluate(() => window.__clicks)).toBeLessThanOrEqual(5)
})

test('UC-02 alternativo: o foco que acaba no meio da etapa conta 1 e mantém a mesma etapa', async ({ page }) => {
  await page.clock.install({ time: MORNING })
  await withSavedTasks(page, [
    {
      id: 'a',
      title: 'Relatório',
      subtasks: [
        { id: '1', title: 'Rascunho' },
        { id: '2', title: 'Revisão' },
      ],
    },
  ])
  await startFocus(page, 'Relatório')
  await page.clock.fastForward(25 * 60_000 + 1000)
  await expect(panel(page).getByText('Short break')).toBeVisible()
  await expect(panel(page).getByRole('heading', { name: 'Rascunho' })).toBeVisible()
  await expect
    .poll(async () => (await savedTasks(page))[0])
    .toMatchObject({ pomodorosDone: 1, subtasks: [{ done: false }, { done: false }] })
})

test('concluir pelo painel uma tarefa atrasada que se repete cria uma só, sem herdar o timer', async ({ page }) => {
  await page.clock.install({ time: MORNING })
  await withSavedTasks(page, [
    { id: 'a', title: 'Treinar', dueDate: '2026-12-01', repeat: 'weekly', subtasks: [{ id: '1', title: 'Aquecer' }] },
  ])
  await startFocus(page, 'Treinar')
  await buttonOf(panel(page), 'Complete step').click()
  await buttonOf(panel(page), 'Complete task').click()
  await expect(panel(page)).toHaveCount(0)
  await expect(section(page, 'Later').getByText('Due Dec 29')).toBeVisible()

  const [done, dueDate, ...others] = await savedTasks(page)
  expect(others).toEqual([])
  expect(done).toMatchObject({ id: 'a', completed: true, subtasks: [{ done: true }] })
  expect(dueDate).toMatchObject({
    completed: false,
    dueDate: '2026-12-29',
    pomodorosDone: 0,
    subtasks: [{ done: false }],
  })
  const timers = await page.evaluate(() => JSON.parse(localStorage.getItem('pomodoro')!))
  expect(timers).toEqual({ active: null, byTask: {} })
})

test('exportar, limpar o navegador e importar devolve a mesma lista, com Hoje, prazo, repetição e focos', async ({
  page,
}) => {
  await page.clock.install({ time: MORNING })
  await withSavedTasks(page, [
    { id: 'a', title: 'Aluguel', dueDate: '2027-01-31', repeat: 'monthly', repeatDay: 31, priority: 'high' },
    { id: 'b', title: 'Ler', todaySince: '2026-12-22', subtasks: [{ id: '1', title: 'Capítulo 1', done: true }] },
  ])
  await startFocus(page, 'Ler')
  await page.clock.fastForward(25 * 60_000 + 1000)
  await expect(panel(page).getByText('Short break')).toBeVisible()
  const data = () =>
    page.evaluate(() => ['tasks', 'focusSessions'].map((key) => JSON.parse(localStorage.getItem(key)!)))
  await expect.poll(async () => (await data())[0].map((t: Task) => t.pomodorosDone)).toEqual([0, 1])
  const before = await data()
  expect(before[1]).toHaveLength(1)

  await buttonOf(page, 'Settings').click()
  const downloading = page.waitForEvent('download')
  await buttonOf(page, 'Export').click()
  const buffer = await readFile(await (await downloading).path())

  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByText('No tasks yet. Add your first one above!')).toBeVisible()

  await buttonOf(page, 'Settings').click()
  await page.getByLabel('Import').setInputFiles({ name: 'copia.json', mimeType: 'application/json', buffer })
  await buttonOf(page, 'Merge').click()
  await expect(page.getByText('Backup imported.')).toBeVisible()
  await expect.poll(data).toEqual(before)
  await expect(card(page, 'Ler')).toContainText('From yesterday')
  await expect(card(page, 'Aluguel')).toContainText('Due Jan 31, 2027')
})

test('tirar o prazo tira o selo e devolve a tarefa para Depois', async ({ page }) => {
  await page.clock.install({ time: MORNING })
  await withSavedTasks(page, [{ id: 'a', title: 'Pagar conta', dueDate: '2026-12-22', repeat: 'monthly' }])
  await card(page, 'Pagar conta').getByRole('link').click()
  await buttonOf(page, 'Remove due date').click()
  await buttonOf(page, 'Back').click()
  await expect(section(page, 'Later').getByText('Pagar conta')).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await expect(page.getByRole('listitem').getByText(/overdue|due |every month/i)).toHaveCount(0)
})
