import { expect, test } from '@playwright/test'
import { card, withSavedTasks, remove, savedTasks } from './helpers'
import type { Task } from '@/tasks/model'

test.describe('lista de tarefas', () => {
  test('lista vazia mostra o convite para criar a primeira', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('No tasks yet. Add your first one above!')).toBeVisible()
  })

  test('criar uma tarefa mostra o título na lista e a data nos detalhes, e sobrevive ao recarregar', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByLabel('Task title').fill('Comprar pão')
    await page.getByRole('button', { name: 'Add' }).click()

    await expect(page.getByLabel('Task title')).toHaveValue('')
    await card(page, 'Comprar pão').getByRole('link').click()
    await expect(page.locator('body')).toContainText(/Created [A-Z][a-z]{2} \d{1,2}, \d{1,2}:\d{2} [AP]M/)

    await page.goto('/')
    await expect(card(page, 'Comprar pão')).toBeVisible()
    const [savedTask] = await savedTasks(page)
    expect(savedTask).toMatchObject({ title: 'Comprar pão', completed: false, priority: 'medium', subtasks: [] })
  })

  test('título vazio mostra erro e não cria nada', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Task title').fill('   ')
    await page.getByRole('button', { name: 'Add' }).click()
    await expect(page.getByText('Enter a task title.')).toBeVisible()
    await expect(page.getByText('No tasks yet. Add your first one above!')).toBeVisible()
  })

  test('concluir e reabrir atualiza o contador e grava completedAt', async ({ page }) => {
    const today = new Date().toLocaleDateString('en-CA')
    await withSavedTasks(page, [
      { id: 'a', title: 'Lavar louça', todaySince: today },
      { id: 'b', title: 'Estudar React', todaySince: today },
    ])
    await expect(page.getByText('0 of 2 done')).toBeVisible()

    const toggle = card(page, 'Lavar louça').getByRole('button', { name: /^Done: Lavar louça/ })
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('1 of 2 done')).toBeVisible()
    let [laundry] = await savedTasks(page)
    expect(laundry.completed).toBe(true)
    expect(Number.isNaN(Date.parse(laundry.completedAt!))).toBe(false)

    await toggle.click()
    await expect(page.getByText('0 of 2 done')).toBeVisible()
    ;[laundry] = await savedTasks(page)
    expect(laundry.completedAt).toBeNull()
  })

  test('excluir remove só a tarefa escolhida, também depois de recarregar', async ({ page }) => {
    await withSavedTasks(page, [
      { id: 'a', title: 'Lavar louça' },
      { id: 'b', title: 'Estudar React' },
    ])
    await remove(page, 'Lavar louça')
    await expect(card(page, 'Lavar louça')).toHaveCount(0)
    await page.reload()
    await expect(card(page, 'Estudar React')).toBeVisible()
    expect((await savedTasks(page)).map((t: Task) => t.id)).toEqual(['b'])
  })
})

test.describe('dados salvos', () => {
  test('tarefas no formato antigo continuam aparecendo e ganham os campos novos', async ({ page }) => {
    await withSavedTasks(page, [{ id: 1, title: 'Tarefa antiga', description: 'Linha 1\nLinha 2', completed: false }])
    await card(page, 'Tarefa antiga').getByRole('link').click()
    await expect(page.getByLabel('Description')).toHaveValue('Linha 1\nLinha 2')

    const [savedTask] = await savedTasks(page)
    expect(savedTask).toMatchObject({
      title: 'Tarefa antiga',
      priority: 'medium',
      subtasks: [],
      pomodorosEstimated: 1,
      pomodorosDone: 0,
      completedAt: null,
    })
    expect(typeof savedTask.id).toBe('string')
    expect(Number.isNaN(Date.parse(savedTask.createdAt))).toBe(false)
  })

  test('conteúdo corrompido não é apagado: vai para tasks_backup', async ({ page }) => {
    await page.goto('/')
    await page.addInitScript(() => localStorage.setItem('tasks', '{isso não é json'))
    await page.reload()
    await expect(page.getByText('No tasks yet. Add your first one above!')).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('tasks_backup'))).toBe('{isso não é json')
  })
})

test.describe('selo "Pending"', () => {
  const createdAt = new Date('2026-12-17T09:00:00')

  test('aparece só para tarefa aberta há 24h ou mais, e surge sozinho com a página aberta', async ({ page }) => {
    await page.clock.install({ time: new Date(createdAt.getTime() + 24 * 3600_000 - 30_000) })
    await withSavedTasks(page, [
      { id: 'a', title: 'Quase um dia', createdAt: createdAt.toISOString() },
      { id: 'b', title: 'Já concluída', createdAt: '2026-12-01T09:00:00', completed: true },
    ])
    await expect(card(page, 'Quase um dia')).not.toContainText('Pending')

    await page.clock.fastForward(60_000)
    await expect(card(page, 'Quase um dia')).toContainText('Pending for 1 day')
    await page.getByText('Completed (1)').click()
    await expect(card(page, 'Já concluída')).not.toContainText('Pending')
  })

  test('conta os dias arredondando para baixo', async ({ page }) => {
    await page.clock.install({ time: new Date(createdAt.getTime() + 60 * 3600_000) })
    await withSavedTasks(page, [{ id: 'a', title: 'Antiga', createdAt: createdAt.toISOString() }])
    await expect(card(page, 'Antiga')).toContainText('Pending for 2 days')
  })
})
