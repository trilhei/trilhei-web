import { expect, test } from '@playwright/test'
import { appReady, card, withSavedTasks } from './helpers'
import type { Page } from '@playwright/test'

const SAVED_TASKS = [
  {
    id: 'a',
    title: 'Study React for the project and write down every question that comes up',
    priority: 'high',
    dueDate: '2026-12-21',
    repeat: 'weekdays',
    subtasks: [
      { id: '1', title: 'Read', done: true },
      { id: '2', title: 'Practice' },
    ],
  },
  { id: 'b', title: 'x'.repeat(200), todaySince: '2026-12-20', description: 'y'.repeat(300) },
  { id: 'c', title: 'Read', completed: true, completedAt: '2026-12-23T11:00:00.000Z' },
  { id: 'd', title: 'Buy bread', createdAt: '2026-12-20T12:00:00.000Z' },
  { id: 'e', title: 'Walk', completed: true, completedAt: '2026-12-21T12:00:00.000Z' },
]

type Color = { r: number; g: number; b: number; a: number }

const measure = (page: Page) =>
  page.evaluate(() => {
    const color = (text: string) => {
      const [r, g, b, a = 1] = text.match(/[\d.]+/g)!.map(Number)
      return { r, g, b, a }
    }
    const blend = (above: Color, below: Color) => ({
      r: above.r * above.a + below.r * (1 - above.a),
      g: above.g * above.a + below.g * (1 - above.a),
      b: above.b * above.a + below.b * (1 - above.a),
      a: 1,
    })
    const backgroundOf = (el: Element | null): Color => {
      if (el === null) return { r: 255, g: 255, b: 255, a: 1 }
      const background = color(getComputedStyle(el).backgroundColor)
      return background.a === 1 ? background : blend(background, backgroundOf(el.parentElement))
    }
    const luminance = ({ r, g, b }: Color) => {
      const [x, y, z] = [r, g, b].map((v) =>
        v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
      )
      return 0.2126 * x + 0.7152 * y + 0.0722 * z
    }
    const visible = (el: Element) => el.checkVisibility() && el.getBoundingClientRect().width > 1
    const isDisabled = (el: Element) => el.closest(':disabled') !== null

    const texts = [...document.querySelectorAll('body *')].filter(
      (el) =>
        visible(el) &&
        !isDisabled(el) &&
        [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent!.trim() !== ''),
    )
    const lowContrast = texts.flatMap((el) => {
      const background = backgroundOf(el)
      const [light, dark] = [
        luminance(blend(color(getComputedStyle(el).color), background)),
        luminance(background),
      ].sort((x, y) => y - x)
      const ratio = (light + 0.05) / (dark + 0.05)
      return ratio < 4.5 ? [`${el.textContent!.trim().slice(0, 30)}: ${ratio.toFixed(2)}`] : []
    })
    const smallButtons = [...document.querySelectorAll('button')].filter(visible).flatMap((el) => {
      const { width, height } = el.getBoundingClientRect()
      return width < 40 || height < 40 ? [`${el.ariaLabel ?? el.textContent}: ${width}x${height}`] : []
    })
    return {
      texts: texts.length,
      overflowWidth: document.documentElement.scrollWidth - window.innerWidth,
      lowContrast,
      smallButtons,
    }
  })

async function check(page: Page) {
  await appReady(page)
  const { texts, ...problems } = await measure(page)
  expect(texts).toBeGreaterThan(1)
  expect(problems).toEqual({ overflowWidth: 0, lowContrast: [], smallButtons: [] })
}

async function checkReview(page: Page) {
  await page.goto('/review/path/concorrencia')
  await expect(page.getByText('Suggested next')).toBeVisible()
  await check(page)
  await page.getByRole('button', { name: 'Follow this path' }).click()
  await check(page)
  for (const topicBox of await page.getByRole('group', { name: 'Topics' }).getByRole('checkbox').all())
    await topicBox.uncheck()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await check(page)
  await page.goto('/review/sistemas?concept=so-concorrencia')
  await expect(page.getByText(/^Builds on:/)).toBeVisible()
  await check(page)
  await page.goto('/review/docker')
  await page.getByRole('button', { name: 'Hide this topic' }).click()
  await page.getByText('Hidden topics').click()
  await check(page)
  await page.getByRole('link', { name: /^React/ }).click()
  await page.getByText('On', { exact: true }).click()
  await check(page)
  for (const [format, answer] of [
    ['Flashcards', 'Show answer'],
    ['True or false', 'True'],
    ['Multiple choice', null],
  ]) {
    await page.getByText(format!, { exact: true }).click()
    await page.getByRole('button', { name: 'Start' }).click()
    await check(page)
    const buttons = answer
      ? page.getByRole('button', { name: answer })
      : page.getByRole('listitem').getByRole('button').first()
    await buttons.click()
    await check(page)
    await page.getByRole('button', { name: 'End session' }).click()
  }
}

async function checkCards(page: Page) {
  await page.goto('/cards')
  await check(page)
  const cards = ['x'.repeat(200), 'Qual é a rede padrão?'].map((question, i) => ({
    id: `${i}`,
    topic: 'y'.repeat(60),
    question,
    answer: 'R',
  }))
  const file = {
    name: 'cards.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ cards: [...cards, {}] })),
  }
  await page.getByLabel('Choose file').setInputFiles(file)
  await expect(page.getByText('2 new, 0 changed, 0 repeated.')).toBeVisible()
  await check(page)
  await page.getByRole('button', { name: 'Import' }).click()
  await page.getByText('Show cards').click()
  await check(page)
  await page.goto('/review')
  await check(page)
}

async function checkGoals(page: Page) {
  await page.goto('/goals')
  await check(page)
  await page.getByRole('button', { name: 'New goal' }).click()
  await page.getByRole('button', { name: 'Save' }).click()
  await page.getByLabel('Name').fill('Learn everything about React and write it down with my own words')
  await page.getByLabel('Steps', { exact: true }).fill(`# Basics\n${'x'.repeat(200)}\nProps\n${'y'.repeat(201)}`)
  await check(page)
  await page
    .getByLabel('Steps', { exact: true })
    .fill(`# Basics\n${'x'.repeat(200)}\nProps\n# ${'z'.repeat(200)}\nState`)
  await check(page)
  await page.getByRole('button', { name: 'Save' }).click()
  await page.getByRole('checkbox').first().check()
  await check(page)
  await page.getByRole('button', { name: 'Edit goal' }).click()
  await page.getByRole('button', { name: 'Edit steps' }).click()
  await check(page)
  await page.goto('/goals')
  await check(page)
  await page.getByRole('link', { name: 'Calendar' }).click()
  await check(page)
  await page.goto('/')
  await check(page)
}

async function checkStudy(page: Page) {
  await page.evaluate(() => {
    const record = { stage: 1, dueDate: '2026-12-23', lastDate: '2026-12-20', reviews: 4, misses: 1 }
    localStorage.setItem('cardReviews', JSON.stringify({ 'redes-roteador-olha': record }))
    const ownCard = { id: 'v', topic: 'y'.repeat(60), theme: 'z'.repeat(60), question: 'P', answer: 'R' }
    localStorage.setItem('cards', JSON.stringify([ownCard]))
    const study = { id: 's', title: 'Review: Redes', study: true, reviewDays: 7, todaySince: '2026-12-23' }
    localStorage.setItem('tasks', JSON.stringify([...JSON.parse(localStorage.getItem('tasks')!), study]))
  })
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Review 1 card' })).toBeVisible()
  await page.getByRole('button', { name: 'Done: Review: Redes' }).click()
  await expect(page.getByRole('group', { name: 'Review it again?' })).toBeVisible()
  await check(page)
  await page.getByRole('button', { name: 'In 15 days' }).click()
  await check(page)
  for (const address of ['/review/redes', '/review/all']) {
    await page.goto(address)
    await page.getByText('Your progress').click()
    await check(page)
  }
  await page.getByRole('button', { name: 'Focus for 25 min' }).click()
  await check(page)
  await page.goto('/')
  await check(page)
  await page.goto('/review/today')
  await expect(page.getByText('0 of 1 done')).toBeVisible()
  await check(page)
}

async function checkBlanks(page: Page) {
  const press = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.goto('/review/docker')
  await page.getByText('Fill in the blank', { exact: true }).click()
  await check(page)
  // A linha mais longa e a resposta de duas peças
  await page.evaluate(() => {
    const record = { stage: 2, dueDate: '2026-12-23', lastDate: '2026-12-16', reviews: 2, misses: 0 }
    localStorage.setItem('cardReviews', JSON.stringify({ 'fill-docker-run-volume': record }))
  })
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Fill in 1 blank' })).toBeVisible()
  await check(page)
  await page.goto('/review/blanks')
  await page.getByRole('textbox', { name: 'Missing part' }).fill('--mount type=volume,source=dados,target=/dados')
  await check(page)
  await press('Check')
  await check(page)
  await press('I missed it')
  await expect(page.getByRole('list', { name: 'Pieces' })).toBeVisible()
  await press('dados:/data')
  await press('Check')
  await check(page)
  await press('Show answer')
  await check(page)
}

const CASES = [
  ...[320, 375, 1024, 1280].map((widthOf) => ({ widthOf, theme: 'default' })),
  ...['light', 'dark', 'dracula'].map((theme) => ({ widthOf: 375, theme })),
]

for (const { widthOf, theme } of CASES) {
  test(`em ${widthOf} px, no tema ${theme}, nada transborda, os textos têm contraste e os botões têm 40 px`, async ({
    page,
  }) => {
    await page.addInitScript((value) => localStorage.setItem('theme', JSON.stringify(value)), theme)
    await page.setViewportSize({ width: widthOf, height: 800 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.clock.install({ time: new Date(2026, 11, 23, 9, 0) })
    await withSavedTasks(page, SAVED_TASKS)
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    await page.getByText(/^Completed/).click()
    await check(page)
    await page.getByRole('button', { name: 'Settings' }).click()
    await check(page)

    for (const address of ['/task/a', '/task/b', '/task/nope', '/summary', '/about']) {
      await page.goto(address)
      await check(page)
    }
    await checkReview(page)
    await checkCards(page)
    await checkGoals(page)
    await page.goto('/task/a')
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await check(page)
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await check(page)
    await page.goto('/task/a')
    await page.getByRole('button', { name: 'Skip to break' }).click()
    await check(page)
    await page.getByRole('button', { name: 'Edit title' }).click()
    await check(page)
    await page.goto('/')
    await check(page)
    await checkStudy(page)
  })
}

for (const { widthOf, theme } of CASES) {
  test(`LACUNA-04.3: em ${widthOf} px, no tema ${theme}, os exercícios cabem na tela e têm contraste`, async ({
    page,
  }) => {
    await page.addInitScript((value) => localStorage.setItem('theme', JSON.stringify(value)), theme)
    await page.setViewportSize({ width: widthOf, height: 800 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.clock.install({ time: new Date(2026, 11, 23, 9, 0) })
    await checkBlanks(page)
  })
}

test('iniciar um foco não desloca a lista no computador', async ({ page }) => {
  await withSavedTasks(page, SAVED_TASKS)
  const position = () => page.getByRole('region', { name: 'Today' }).evaluate((el) => el.getBoundingClientRect().left)
  const before = await position()
  await page.goto('/task/a')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page.getByRole('complementary', { name: 'In progress' })).toBeVisible()
  expect(await position()).toBe(before)
})

test('os traços do foco só têm transição para quem não pediu menos movimento', async ({ page }) => {
  await withSavedTasks(page, [{ id: 'a', title: 'A' }])
  await page.goto('/task/a')
  const duration = () =>
    page
      .locator('[data-tick]')
      .first()
      .evaluate((el) => getComputedStyle(el).transitionDuration)
  expect(await duration()).not.toBe('0s')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(await duration()).toBe('0s')
})

test('quem pede menos movimento não vê nenhuma transição nem animação', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await withSavedTasks(page, SAVED_TASKS)
  const animated = () =>
    page.evaluate(
      () =>
        [...document.querySelectorAll('body *')].filter((el) => {
          const { transitionDuration, animationName } = getComputedStyle(el)
          return animationName !== 'none' || transitionDuration.split(',').some((value) => parseFloat(value) > 0)
        }).length,
    )
  for (const address of [
    '/',
    '/task/a',
    '/summary',
    '/about',
    '/goals',
    '/goals/calendar',
    '/review',
    '/review/redes',
    '/review/docker',
    '/review/path/concorrencia',
    '/cards',
  ]) {
    await page.goto(address)
    await expect(page.getByRole('heading').first()).toBeVisible()
    expect(await animated(), address).toBe(0)
  }
})

test('pelo teclado: Tab chega ao círculo e ao título, e Enter abre os detalhes', async ({ page }) => {
  await withSavedTasks(page, [{ id: 'a', title: 'Read' }])
  await page.getByLabel('Repeat').focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Done: Read' })).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Done: Read' })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Tab')
  await expect(card(page, 'Read').getByRole('link')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/task\/a$/)
})
