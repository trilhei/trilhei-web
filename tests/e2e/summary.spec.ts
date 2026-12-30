import { expect, test } from '@playwright/test'
import { withSavedTasks } from './helpers'

test('UC-06 e UC-10: escolher 10 minutos; o foco feito hoje aparece no resumo, com o estimado contra o feito', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 11, 23, 9, 0) })
  await withSavedTasks(page, [{ id: 'a', title: 'Relatório' }])
  await page.getByRole('listitem').getByRole('link').click()
  await page.getByText('10', { exact: true }).click()
  await expect(page.getByRole('timer')).toHaveText('10:00')
  await page.reload()
  await expect(page.getByRole('radio', { name: '10 minutes' })).toBeChecked()
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.clock.fastForward(10 * 60_000 + 1000)
  await expect(page.getByText('1 of 1 pomodoros')).toBeVisible()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: /^Done: Relatório/ }).click()

  await page.getByRole('link', { name: 'Summary', exact: true }).click()
  await expect(page.getByRole('list', { name: 'Focus time per day' })).toContainText('Wed10 min')
  await expect(page.getByRole('list', { name: 'What you did' })).toHaveText(
    'RelatórioCompleted, estimated 1, did 110 min',
  )
  await page.getByRole('button', { name: 'Previous week' }).click()
  await expect(page.getByText('Nothing recorded this week.')).toBeVisible()
})

test('UC-12: a rotina da semana vira uma linha, e a tarefa excluída continua no resumo', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 25, 18, 0) })
  const days = [21, 22, 23, 24, 25]
  const at = (day: number) => new Date(2026, 11, day, 9).toISOString()
  await withSavedTasks(page, [
    ...days.map((day) => ({
      id: `d${day}`,
      title: 'Duolingo',
      completed: true,
      completedAt: at(day),
      pomodorosDone: 1,
    })),
    { id: 'x', title: 'Old idea' },
  ])
  await page.evaluate(
    (focusSessions) => localStorage.setItem('focusSessions', JSON.stringify(focusSessions)),
    [
      ...days.map((day) => ({ id: `d${day}:1`, taskId: `d${day}`, title: 'Duolingo', at: at(day), minutes: 10 })),
      { id: 'x:1', taskId: 'x', title: 'Old idea', at: at(22) },
    ],
  )
  await page.goto('/task/x')
  await page.getByRole('button', { name: 'Delete task' }).click()
  await page.goto('/summary')
  await expect(page.getByRole('list', { name: 'What you did' }).getByRole('listitem')).toHaveText([
    'Duolingo5 times, estimated 5, did 550 min',
    'Old ideaDeleted, did 125 min',
  ])
  await expect(page.getByText('1 h 15 min')).toBeVisible()
})
