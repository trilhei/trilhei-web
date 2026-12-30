import { expect, test } from '@playwright/test'
import { card, withSavedTasks, savedTasks } from './helpers'
import type { Page } from '@playwright/test'
import type { Task } from '@/tasks/model'

const section = (page: Page, name: string) => page.getByRole('region', { name })
const NIGHT = new Date(2026, 11, 23, 23, 58)

test('UC-01: escolher o dia, sem limite de tarefas, e reencontrar tudo no dia seguinte', async ({ page }) => {
  await page.clock.install({ time: NIGHT })
  await withSavedTasks(
    page,
    ['A1', 'B2', 'C3', 'D4', 'E5'].map((title) => ({ id: title, title, priority: 'high' })),
  )
  await expect(section(page, 'Today')).toContainText('Drag a task here, or tap its sun, to do it today.')

  for (const title of ['A1', 'B2', 'C3']) await card(page, title).getByRole('button', { name: 'Do today' }).click()
  await card(page, 'D4').getByRole('button', { name: 'Do today' }).click()
  await expect(section(page, 'Today')).toContainText('0 of 4 done')
  await card(page, 'D4').getByRole('button', { name: 'Move to Later' }).click()
  await expect(section(page, 'Later').getByRole('listitem')).toHaveCount(2)

  await page.clock.fastForward(3 * 60_000)
  await expect(section(page, 'Today').getByText('From yesterday')).toHaveCount(3)
  await page.reload()
  await expect(section(page, 'Today').getByRole('listitem')).toHaveCount(3)
  expect((await savedTasks(page)).map((t: Task) => t.todaySince)).toEqual([
    '2026-12-23',
    '2026-12-23',
    '2026-12-23',
    null,
    null,
  ])
})

test('UC-02: concluir as etapas e a tarefa pelo painel, sem sair da lista', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 23, 9, 0) })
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
  await page.getByRole('listitem').getByRole('link').click()
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByRole('button', { name: 'Back', exact: true }).click()

  const panel = page.getByRole('complementary', { name: 'In progress' })
  await panel.getByRole('button', { name: 'Complete step' }).click()
  await expect(panel.getByRole('heading', { name: 'Revisão' })).toBeVisible()
  await expect(panel.getByRole('button', { name: 'Pause' })).toBeVisible()
  await panel.getByRole('button', { name: 'Complete step' }).click()
  await panel.getByRole('button', { name: 'Complete task' }).click()
  await expect(panel).toHaveCount(0)
  await expect(page).toHaveURL('/')
  expect((await savedTasks(page))[0]).toMatchObject({
    completed: true,
    subtasks: [{ done: true }, { done: true }],
  })
})
