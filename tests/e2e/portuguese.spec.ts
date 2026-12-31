import { expect, test } from '@playwright/test'
import { appReady, card, savedTasks, withSavedTasks } from './helpers'
import { check } from './screen'
import { en } from '../../src/language/en'
import { pt } from '../../src/language/pt'
import type { Page } from '@playwright/test'

const MORNING = new Date(2026, 11, 23, 9, 0)

// Só palavras que não existem em português. "No", "for" e "me" ficam de fora
const ENGLISH =
  /\b(the|and|your|you|with|from|this|tasks?|goals?|steps?|review|focus|break|today|later|due|settings|back|save|cancel|start|pause|done|cards?|topics?|level|add|edit|delete|new|show|next(?!\.js)|all|every|day|week|month|not|of|to)\b/i

const sentences = (texts: object): string[] =>
  Object.values(texts).flatMap((value) =>
    typeof value === 'string' ? [value] : typeof value === 'object' ? sentences(value) : [],
  )
// Os textos fixos do inglês que mudam em português, como "High" e "Off"
const inPortuguese = new Set(sentences(pt))
const onlyInEnglish = new Set(sentences(en).filter((text) => !inPortuguese.has(text)))

// O conteúdo de estudo e o nome "English" são marcados com lang. A busca fica dentro do body, porque a própria página
// também tem lang="pt-BR"
const textsOf = (page: Page) =>
  page.evaluate(() => {
    const marked = [...document.body.querySelectorAll<HTMLElement>('[lang]:not([role="status"] > *)')]
    marked.forEach((el) => (el.hidden = true))
    const attributes = ['aria-label', 'title', 'placeholder', 'alt'].flatMap((name) =>
      [...document.body.querySelectorAll(`[${name}]:not([lang])`)].map((el) => el.getAttribute(name)!),
    )
    const visible = document.body.innerText.split('\n')
    marked.forEach((el) => (el.hidden = false))
    return [...visible, ...attributes].map((text) => text.trim()).filter(Boolean)
  })

async function checkScreen(page: Page) {
  await appReady(page)
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
  const texts = await textsOf(page)
  expect(texts.length).toBeGreaterThan(2)
  expect(texts.filter((text) => ENGLISH.test(text) || onlyInEnglish.has(text))).toEqual([])
  await check(page)
}

const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const open = async (page: Page, address: string) => {
  await page.goto(address)
  await checkScreen(page)
}

test.use({ locale: 'pt-BR', viewport: { width: 320, height: 800 } })
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install({ time: MORNING })
})

test.describe('em 320 px, nenhuma tela mostra inglês, corta um texto ou quebra uma palavra', () => {
  test('tarefas, foco, resumo e menu', async ({ page }) => {
    await page.goto('/')
    await checkScreen(page)
    await press(page, 'Adicionar')
    await expect(page.getByText('Escreva o título da tarefa.')).toBeVisible()
    await checkScreen(page)
    await withSavedTasks(page, [
      {
        id: 'a',
        title: 'Ler',
        priority: 'high',
        dueDate: '2026-12-22',
        repeat: 'weekdays',
        study: true,
        subtasks: [{ id: '1', title: 'Capítulo 1' }],
      },
      { id: 'b', title: 'Correr', priority: 'low', todaySince: '2026-12-20', repeat: 'monthly', dueDate: '2027-01-10' },
      { id: 'c', title: 'Cozinhar', createdAt: '2026-12-20T12:00:00.000Z' },
      { id: 'd', title: 'Caminhar', completed: true, completedAt: '2026-12-22T12:00:00.000Z' },
    ])
    await page.getByText(/^Concluídas/).click()
    await checkScreen(page)
    await press(page, 'Configurações')
    await checkScreen(page)
    for (const address of ['/about', '/task/a', '/task/nope']) await open(page, address)
    await page.goto('/task/a')
    await press(page, 'Editar título')
    await checkScreen(page)
    await page.goto('/task/a')
    await press(page, 'Começar')
    await checkScreen(page)
    await press(page, 'Voltar')
    await checkScreen(page)
    await page.goto('/task/a')
    await press(page, 'Pular para a pausa')
    await checkScreen(page)
    await open(page, '/summary')
    await page.goto('/')
    await press(page, 'Concluída: Ler')
    await expect(page.getByRole('group', { name: 'Revisar de novo?' })).toBeVisible()
    await checkScreen(page)
    await press(page, 'Amanhã')
    await checkScreen(page)
  })

  test('metas e calendário', async ({ page }) => {
    await open(page, '/goals')
    await press(page, 'Nova meta')
    await press(page, 'Salvar')
    await checkScreen(page)
    await page.getByLabel('Nome').fill('Curso')
    await page.getByLabel('Etapas', { exact: true }).fill('# Um\nPrimeira\nSegunda')
    await checkScreen(page)
    await press(page, 'Salvar')
    await expect(page.getByText('0 de 2 etapas')).toBeVisible()
    await page.getByRole('checkbox').first().check()
    await checkScreen(page)
    await press(page, 'Editar meta')
    await checkScreen(page)
    await press(page, 'Editar etapas')
    await checkScreen(page)
    await open(page, '/goals')
    await open(page, '/goals/calendar')
    await open(page, '/')
  })

  test('assuntos, trilha e cartões da pessoa', async ({ page }) => {
    await page.goto('/review')
    await expect(page.getByRole('link', { name: /^React/ })).toBeVisible()
    await checkScreen(page)
    await page.goto('/review/path/concorrencia')
    await expect(page.getByText('Sugerido a seguir')).toBeVisible()
    await checkScreen(page)
    await press(page, 'Seguir esta trilha')
    await checkScreen(page)
    await page.goto('/review/sistemas?concept=so-concorrencia')
    await expect(page.getByText(/^Tem como base:/)).toBeVisible()
    await checkScreen(page)
    await press(page, 'Esconder este assunto')
    await page.getByText('Assuntos escondidos').click()
    await checkScreen(page)
    await open(page, '/cards')
    const cards = [{ topic: 'Bancos de dados', question: 'O que é um índice?', answer: 'Uma cópia ordenada' }, {}]
    const file = { name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ cards })) }
    await page.getByLabel('Escolher arquivo').setInputFiles(file)
    await expect(page.getByText('1 novo, 0 alterados, 0 repetidos.')).toBeVisible()
    await checkScreen(page)
    await press(page, 'Importar')
    await page.getByText('Mostrar cartões').click()
    await expect(page.getByRole('heading', { name: 'Bancos de dados' })).toBeVisible()
  })

  test('sessões e progresso', async ({ page }) => {
    await page.goto('/review/react')
    await page.getByText('Ligado', { exact: true }).click()
    await checkScreen(page)
    for (const [format, answer] of [
      ['Flashcards', 'Mostrar resposta'],
      ['Verdadeiro ou falso', 'Verdadeiro'],
      ['Múltipla escolha', null],
    ]) {
      await page.getByText(format!, { exact: true }).click()
      await press(page, 'Começar')
      await checkScreen(page)
      if (answer) await press(page, answer)
      else await page.getByRole('listitem').getByRole('button').first().click()
      await checkScreen(page)
      await press(page, 'Encerrar sessão')
    }
    await page.evaluate(() => {
      const record = (stage: number) => ({
        stage,
        dueDate: '2026-12-23',
        lastDate: '2026-12-20',
        reviews: 4,
        misses: 1,
      })
      const cardReviews = { 'redes-roteador-olha': record(1), 'fill-docker-run-volume': record(2) }
      localStorage.setItem('cardReviews', JSON.stringify(cardReviews))
    })
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Revisar 1 cartão' })).toBeVisible()
    await checkScreen(page)
    await page.goto('/review/redes')
    await page.getByText('Seu progresso').click()
    await checkScreen(page)
    await press(page, 'Focar por 25 min')
    await checkScreen(page)
    await page.goto('/review/today')
    await press(page, 'O endereço IP de destino')
    await checkScreen(page)
    await press(page, 'Próximo')
    await expect(page.getByText('Sessão concluída')).toBeVisible()
    await checkScreen(page)
    await page.goto('/review/blanks')
    await press(page, 'Conferir')
    await checkScreen(page)
    await page.getByRole('textbox', { name: 'Parte que falta' }).fill('dados')
    await press(page, 'Conferir')
    await checkScreen(page)
    await press(page, 'Errei')
    await expect(page.getByRole('list', { name: 'Peças' })).toBeVisible()
    await checkScreen(page)
  })
})

test('a conferência acusa um texto em inglês e uma palavra quebrada', async ({ page }) => {
  await page.goto('/')
  await checkScreen(page)
  const add = (text: string, width: string) =>
    page.evaluate(
      ([content, size]) => {
        const paragraph = Object.assign(document.createElement('p'), { id: 'extra', textContent: content })
        Object.assign(paragraph.style, { width: size, overflowWrap: 'anywhere' })
        document.querySelector('#root')!.append(paragraph)
      },
      [text, width],
    )
  await add('Off', 'auto')
  await expect(checkScreen(page)).rejects.toThrow('Off')
  await page.evaluate(() => document.querySelector('#extra')!.remove())
  await add('Configurações', '40px')
  await expect(checkScreen(page)).rejects.toThrow('brokenWords')
})

test.describe('os caminhos principais, em português', () => {
  test('UC-01: a tarefa vai para Hoje, e o foco começa nela', async ({ page }) => {
    await withSavedTasks(page, [
      { id: 'a', title: 'Estudar', subtasks: [{ id: '1', title: 'Ler o capítulo' }] },
      { id: 'b', title: 'Pagar conta', dueDate: '2026-12-22' },
    ])
    await expect(card(page, 'Pagar conta')).toContainText('Atrasada')
    await card(page, 'Estudar').getByRole('button', { name: 'Fazer hoje' }).click()
    await expect(page.getByRole('region', { name: 'Hoje' }).getByRole('listitem')).toHaveCount(2)
    await card(page, 'Estudar').getByRole('link').click()
    await press(page, 'Começar')
    await press(page, 'Voltar')
    const panel = page.getByRole('complementary', { name: 'Em andamento' })
    await expect(panel.getByRole('heading', { name: 'Ler o capítulo' })).toBeVisible()
    await page.clock.fastForward(25 * 60_000 + 1000)
    await expect(panel.getByText('Pausa curta')).toBeVisible()
    await expect.poll(async () => (await savedTasks(page))[0].pomodorosDone).toBe(1)
  })

  test('concluir pelo painel uma tarefa que se repete cria a próxima', async ({ page }) => {
    await withSavedTasks(page, [
      { id: 'a', title: 'Treinar', dueDate: '2026-12-01', repeat: 'weekly', subtasks: [{ id: '1', title: 'Aquecer' }] },
    ])
    await card(page, 'Treinar').getByRole('link').click()
    await press(page, 'Começar')
    await press(page, 'Voltar')
    await press(page, 'Concluir etapa')
    await press(page, 'Concluir tarefa')
    await expect(page.getByRole('region', { name: 'Depois' }).getByText('Para 29 de dez')).toBeVisible()
    expect(await savedTasks(page)).toHaveLength(2)
  })

  test('a tarefa apagada volta com "Desfazer"', async ({ page }) => {
    await withSavedTasks(page, [{ id: 'a', title: 'Ler' }])
    const before = await savedTasks(page)
    await card(page, 'Ler').getByRole('link').click()
    await press(page, 'Apagar tarefa')
    await expect(page.getByText('Tarefa apagada')).toBeVisible()
    await press(page, 'Desfazer')
    await expect(card(page, 'Ler')).toBeVisible()
    expect(await savedTasks(page)).toEqual(before)
  })

  test('exportar, limpar o navegador e importar devolve a mesma lista', async ({ page }) => {
    await withSavedTasks(page, [
      { id: 'a', title: 'Aluguel', dueDate: '2027-01-31', repeat: 'monthly', repeatDay: 31, priority: 'high' },
      { id: 'b', title: 'Ler', todaySince: '2026-12-22' },
    ])
    const before = await savedTasks(page)
    await press(page, 'Configurações')
    const downloading = page.waitForEvent('download')
    await press(page, 'Exportar')
    const path = await (await downloading).path()
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await expect(page.getByText(/^Nenhuma tarefa ainda/)).toBeVisible()
    await press(page, 'Configurações')
    await page.getByLabel('Importar').setInputFiles(path)
    await expect(page.getByText('Esta cópia tem 2 tarefas, 2 novas.')).toBeVisible()
    await press(page, 'Juntar')
    await expect(page.getByText('Cópia importada.')).toBeVisible()
    await expect.poll(() => savedTasks(page)).toEqual(before)
    await expect(card(page, 'Aluguel')).toContainText('Para 31 de jan de 2027')
    await expect(card(page, 'Ler')).toContainText('De ontem')
  })
})
