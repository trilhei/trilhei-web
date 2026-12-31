import { expect, test } from '@playwright/test'
import { card, withSavedTasks, savedTasks } from './helpers'
import type { Page } from '@playwright/test'
import type { Task } from '@/tasks/model'

const start = (page: Page) => page.getByRole('button', { name: 'Start', exact: true }).click()
const goBackTo = (page: Page) => page.getByRole('button', { name: 'Back', exact: true }).click()
const panel = (page: Page) => page.getByRole('complementary', { name: 'In progress' })

test.describe('timer persistente', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-23T09:00:00') })
    await withSavedTasks(page, [
      {
        id: 'a',
        title: 'Tarefa A',
        subtasks: [
          { id: 's1', title: 'Rascunho', done: true },
          { id: 's2', title: 'Revisão' },
        ],
      },
      { id: 'b', title: 'Tarefa B' },
    ])
    await page.goto('/task/a')
    await page.clock.pauseAt(new Date('2026-12-23T09:30:00'))
  })

  test('ir à lista mostra o painel correndo, e voltar não zera o tempo nem as etapas', async ({ page }) => {
    await start(page)
    await page.clock.runFor(60_000)
    await goBackTo(page)
    await expect(panel(page)).toContainText('Revisão')
    await expect(panel(page).getByRole('timer')).toHaveText('24:00')
    await page.clock.runFor(60_000)
    await expect(panel(page).getByRole('timer')).toHaveText('23:00')
    await expect(card(page, 'Tarefa A')).toContainText('In progress')

    await panel(page).getByRole('link', { name: 'Tarefa A' }).click()
    await expect(page.getByRole('timer')).toHaveText('23:00')
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    await expect(page.getByRole('checkbox', { name: 'Step done: Rascunho' })).toBeChecked()
  })

  test('recarregar mantém o timer rodando', async ({ page }) => {
    await start(page)
    await page.clock.runFor(60_000)
    await page.reload()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    await expect(page.getByRole('timer')).toHaveText(/^2[34]:/)
  })

  test('iniciar B pausa A, e o painel passa a mostrar B', async ({ page }) => {
    await start(page)
    await page.clock.runFor(60_000)
    await goBackTo(page)
    await card(page, 'Tarefa B').getByRole('link').click()
    await start(page)
    await goBackTo(page)
    await expect(panel(page).getByRole('link', { name: 'Tarefa B' })).toBeVisible()
    await card(page, 'Tarefa A').getByRole('link').click()
    await expect(page.getByRole('timer')).toHaveText('24:00')
    await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible()
  })

  test('o foco que termina na lista conta uma vez, e concluir a tarefa tira o painel', async ({ page }) => {
    await start(page)
    await goBackTo(page)
    await page.clock.fastForward(25 * 60_000 + 1_000)
    await expect(panel(page)).toContainText('Short break')
    await expect.poll(async () => (await savedTasks(page)).map((t: Task) => t.pomodorosDone)).toEqual([1, 0])
    await card(page, 'Tarefa A')
      .getByRole('button', { name: /^Done: Tarefa A/ })
      .click()
    await expect(panel(page)).toBeHidden()
  })
})
