import { expect, test } from '@playwright/test'
import { withSavedTasks, savedTasks } from './helpers'
import type { Page } from '@playwright/test'

const section = (page: Page, name: string) => page.getByRole('region', { name })

test('UC-05: manter uma rotina semanal, desfazer um engano e reencontrá-la no dia', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 23, 9, 0) })
  await withSavedTasks(page, [{ id: 'a', title: 'Regar as plantas' }])
  await page.getByRole('listitem').getByRole('link').click()
  await page.getByLabel('Due date').fill('2026-12-23')
  await page.getByLabel('Repeat').selectOption({ label: 'Every week' })
  await page.getByRole('button', { name: 'Back', exact: true }).click()

  await expect(section(page, 'Today').getByText('Due today')).toBeVisible()
  await section(page, 'Today')
    .getByRole('button', { name: /^Done: Regar as plantas/ })
    .click()
  await expect(section(page, 'Later').getByText('Due Dec 30')).toBeVisible()

  await page.reload()
  await section(page, 'Today')
    .getByRole('button', { name: /^Done: Regar as plantas/ })
    .click()
  await expect(section(page, 'Later')).toHaveCount(0)
  expect(await savedTasks(page)).toHaveLength(1)

  await section(page, 'Today')
    .getByRole('button', { name: /^Done: Regar as plantas/ })
    .click()
  await page.clock.setSystemTime(new Date(2026, 11, 30, 9, 0))
  await page.reload()
  await expect(section(page, 'Today').getByText('Due today')).toBeVisible()
  await expect(page.getByText('Completed (1)')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ visible: true })).toHaveCount(1)
  await page.getByText('Completed (1)').click()
  await expect(page.getByRole('listitem').filter({ visible: true })).toHaveCount(2)
})
