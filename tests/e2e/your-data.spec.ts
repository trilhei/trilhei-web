import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { card, withSavedTasks, remove, savedTasks } from './helpers'
import type { Page } from '@playwright/test'
import type { Task } from '@/tasks/model'

const titles = async (page: Page) => (await savedTasks(page)).map((t: Task) => t.title)

test.describe('dados protegidos', () => {
  test('excluir e desfazer devolve a tarefa à mesma posição, mesmo depois de recarregar', async ({ page }) => {
    await withSavedTasks(page, [
      { id: 'a', title: 'A' },
      { id: 'b', title: 'B' },
      { id: 'c', title: 'C' },
    ])
    await remove(page, 'B')
    await expect(card(page, 'B')).toBeHidden()
    await page.getByRole('button', { name: 'Undo' }).click()
    await page.reload()
    expect(await titles(page)).toEqual(['A', 'B', 'C'])
  })

  test('a cópia exportada recupera a lista em um navegador limpo', async ({ page, browser, baseURL }) => {
    const list = [
      {
        id: 'a',
        title: 'Relatório',
        description: 'Linha 1\nLinha 2',
        priority: 'high',
        pomodorosEstimated: 4,
        pomodorosDone: 2,
        subtasks: [{ id: 's', title: 'Dados', done: true }],
      },
      { id: 'b', title: '<img src=x onerror="window.__xss=1">', completed: true },
    ]
    await withSavedTasks(page, list)
    const before = await savedTasks(page)
    await page.getByRole('button', { name: 'Settings' }).click()
    const downloading = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export' }).click()
    const text = await readFile(await (await downloading).path(), 'utf8')

    const other = await browser.newContext({ baseURL })
    const clean = await other.newPage()
    await clean.goto('/')
    await clean.getByRole('button', { name: 'Settings' }).click()
    await clean
      .getByLabel('Import')
      .setInputFiles({ name: 'copia.json', mimeType: 'application/json', buffer: Buffer.from(text) })
    await clean.getByRole('button', { name: 'Replace' }).click()
    await clean.getByRole('button', { name: 'Yes, replace all' }).click()
    await expect(clean.getByText('Backup imported.')).toBeVisible()
    expect(await savedTasks(clean)).toEqual(before)
    await clean.keyboard.press('Escape')
    await expect(clean.getByRole('group', { name: 'Settings' })).toBeHidden()
    await clean.getByText(/^Completed/).click()
    await expect(clean.getByText('<img src=x onerror="window.__xss=1">')).toBeVisible()
    expect(await clean.evaluate(() => window.__xss)).toBeUndefined()
    await other.close()
  })

  test('o que muda em uma aba aparece na outra, sem apagar nada', async ({ page, context }) => {
    await withSavedTasks(page, [{ id: 'a', title: 'A' }])
    const other = await context.newPage()
    await other.goto('/')
    await other.getByLabel('Task title').fill('Criada na outra aba')
    await other.getByRole('button', { name: 'Add' }).click()
    await expect(card(page, 'Criada na outra aba')).toBeVisible()
    await page.getByLabel('Task title').fill('Criada aqui')
    await page.getByRole('button', { name: 'Add' }).click()
    await expect(card(other, 'Criada aqui')).toBeVisible()
    expect(await titles(other)).toEqual(['A', 'Criada na outra aba', 'Criada aqui'])
  })

  test('o foco que termina com duas abas abertas conta 1 pomodoro e 1 registro', async ({ page, context }) => {
    const endsAt = Date.now() + 6_000
    await withSavedTasks(page, [{ id: 'a', title: 'A' }])
    await page.evaluate((end) => {
      const state = { period: 'focus', running: true, endsAt: end, remainingMs: 25 * 60_000, completedFocuses: 0 }
      localStorage.setItem('pomodoro', JSON.stringify({ active: 'a', byTask: { a: state } }))
    }, endsAt)
    const other = await context.newPage()
    await Promise.all([page.goto('/task/a'), other.goto('/task/a')])
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    await expect(other.getByRole('button', { name: 'Pause' })).toBeVisible()
    for (const tab of [page, other]) {
      await expect(tab.getByText('Short break')).toBeVisible({ timeout: 12_000 })
      await expect(tab.getByText('1 of 1 pomodoros')).toBeVisible()
    }
    await page.waitForTimeout(1_000)
    expect((await savedTasks(page))[0].pomodorosDone).toBe(1)
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('focusSessions')!).length)).toBe(1)
  })
})
