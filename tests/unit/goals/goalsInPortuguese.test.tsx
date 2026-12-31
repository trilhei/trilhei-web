import { act, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { readSaved } from '../../helpers/readSaved'
import { renderApp } from '../../helpers/renderApp'
import { step, testGoal } from '../../helpers/testGoal'
import type { Goal, GoalPeriod } from '@/goals/model'

const open = (path: string, goals: Goal[] = [testGoal()]) => {
  localStorage.setItem('goals', JSON.stringify(goals))
  return renderApp(path, { language: 'pt', alerts: fakeAlerts() })
}
const buttonOf = (name: string) => screen.getByRole('button', { name })
const clickOn = (name: string) => fireEvent.click(buttonOf(name))
const radioOf = (name: string) => screen.getByRole('radio', { name })
const checkboxOf = (name: string) => screen.getByRole('checkbox', { name })
const typeIn = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const textsOf = (role: string) => screen.getAllByRole(role).map((item) => item.textContent)

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 29, 9))
  localStorage.clear()
})
afterEach(() => vi.useRealTimers())

describe('lista de metas em português', () => {
  it('sem metas, convida a criar a primeira', () => {
    open('/goals', [])
    expect(screen.getByRole('heading', { level: 1, name: 'Metas' })).toBeInTheDocument()
    expect(
      screen.getByText('Nenhuma meta ainda. Adicione um curso ou um projeto e faça um pouco por dia.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Calendário' })).toBeNull()
  })

  it('mostra as seções e a linha de cada meta', () => {
    const goal = (id: string, period: GoalPeriod, endDate: string, extra = {}) =>
      testGoal({ id, name: id, period, endDate, pace: null, modules: [], ...extra })
    open('/goals', [
      goal('A', 'year', '2026-12-31', { modules: testGoal().modules, pace: testGoal().pace }),
      goal('B', 'month', '2027-01-31'),
      goal('W', 'week', '2027-01-03', { paused: true }),
      goal('D', 'month', '2026-11-30'),
      goal('E', 'month', '2026-11-30', { completedAt: '2026-11-20T12:00:00.000Z' }),
    ])
    expect(screen.getAllByRole('region').map((region) => region.getAttribute('aria-label'))).toEqual([
      'Não terminadas',
      'Semana',
      'Mês',
      'Ano',
    ])
    const lineOf = (name: string) => screen.getByRole('link', { name: new RegExp(`^${name}`) }).textContent
    expect(lineOf('A')).toBe('A0 de 3 etapas1 etapa por dia, de seg a sexTermina por volta de 31 de dez')
    expect(lineOf('B')).toBe('BAté 31 de jan de 2027')
    expect(lineOf('W')).toBe('WPausada')
    expect(lineOf('D')).toBe('DAté 30 de nov')
    expect(screen.getByText('Concluídas (1)')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Calendário' })).toBeInTheDocument()
  })

  it('metas que não abrem são explicadas', () => {
    localStorage.setItem('goals', '{')
    renderApp('/goals', { language: 'pt', alerts: fakeAlerts() })
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível abrir suas metas. Uma cópia dos dados com defeito ficou neste navegador. Suas tarefas estão seguras.',
    )
  })
})

describe('nova meta em português', () => {
  it('mostra o período, as etapas e o ritmo, e grava como em inglês', async () => {
    open('/goals', [])
    clickOn('Nova meta')
    clickOn('Salvar')
    expect(screen.getByRole('alert')).toHaveTextContent('Escreva o nome da meta.')
    typeIn('Nome', 'Curso')
    const period = screen.getByRole('group', { name: 'Período' })
    expect(period).toHaveTextContent('SemanaMêsAnoEste mêsaté 31 de dezPróximo mêsaté 31 de jan de 2027')
    fireEvent.click(radioOf('Semana'))
    expect(radioOf('Esta semana, até 3 de jan de 2027')).toBeChecked()
    expect(radioOf('Próxima semana, até 10 de jan de 2027')).toBeInTheDocument()
    fireEvent.click(radioOf('Ano'))
    expect(radioOf('Este ano, até 31 de dez')).toBeChecked()
    fireEvent.click(radioOf('Próximo ano, até 31 de dez de 2027'))

    expect(screen.getByText('Uma etapa por linha. Comece com # para dar nome a um módulo.')).toBeInTheDocument()
    expect(screen.getByLabelText('Etapas')).toHaveAttribute('placeholder', '# Módulo 1\nPrimeira etapa\nSegunda etapa')
    typeIn('Etapas', 'x'.repeat(201))
    expect(screen.getByText('A linha 1 tem mais de 200 caracteres.')).toBeInTheDocument()
    typeIn('Etapas', 'JSX')
    expect(screen.getByText('1 etapa')).toBeInTheDocument()
    typeIn('Etapas', '# Início\nJSX\nProps\n# Fim\nState')
    expect(screen.getByText('2 módulos, 3 etapas')).toBeInTheDocument()

    const pace = screen.getByRole('group', { name: 'Etapas por dia' })
    expect(within(pace).getAllByRole('radio')).toHaveLength(4)
    expect(radioOf('1 etapa')).toBeChecked()
    expect(radioOf('2 etapas')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Dias' })).toHaveTextContent('SegTerQuaQuiSexSábDom')
    expect(checkboxOf('Sex')).toBeChecked()
    expect(checkboxOf('Dom')).not.toBeChecked()
    expect(screen.getByText('A próxima etapa vai para Hoje nesses dias.')).toBeInTheDocument()
    fireEvent.click(checkboxOf('Dom'))
    fireEvent.click(radioOf('Sem ritmo diário'))
    expect(screen.getByText('As etapas não vão para Hoje sozinhas.')).toBeInTheDocument()
    fireEvent.click(radioOf('1 etapa'))
    await act(async () => clickOn('Salvar'))
    expect(readSaved('goals')[0]).toMatchObject({
      name: 'Curso',
      period: 'year',
      endDate: '2027-12-31',
      pace: { perDay: 1, days: [0, 1, 2, 3, 4, 5] },
      modules: [{ name: 'Início' }, { name: 'Fim' }],
    })
  })
})

describe('meta em português', () => {
  it('mostra o andamento, o ritmo, a previsão e as datas', () => {
    const modules = [
      { id: 'x', name: 'Base', steps: [step('a', 'JSX', '2026-12-28'), step('b', 'Props'), step('c', 'State')] },
    ]
    open('/goals/m', [testGoal({ modules, endDate: '2026-12-29' })])
    expect(screen.getByRole('progressbar', { name: 'Andamento da meta' })).toBeInTheDocument()
    expect(screen.getByText('1 de 3 etapas')).toBeInTheDocument()
    expect(screen.getByText('1 de 3')).toBeInTheDocument()
    expect(
      screen.getByText('Termina por volta de 30 de dez, depois do prazo de 29 de dez, 3 etapas nesta semana'),
    ).toBeInTheDocument()
    expect(textsOf('listitem')).toEqual(['JSX28 de dez', 'PropsHoje', 'StateQua, 30 de dez'])
    expect(checkboxOf('Etapa feita: JSX')).toBeChecked()
    clickOn('Pausar')
    expect(screen.getByText('Pausada')).toBeInTheDocument()
    clickOn('Continuar')
    clickOn('Mais uma etapa')
    expect(buttonOf('Mais uma etapa')).toBeDisabled()
  })

  it('explica a meta que passou do prazo, e o período antigo continua entre as opções', () => {
    open('/goals/m', [testGoal({ endDate: '2026-11-30', period: 'month' })])
    expect(
      screen.getByText('Esta meta terminou em 30 de nov. Edite para escolher outro período, conclua ou apague.'),
    ).toBeInTheDocument()
    clickOn('Editar meta')
    expect(radioOf('Até 30 de nov')).toBeChecked()
    clickOn('Cancelar')
    expect(buttonOf('Editar meta')).toBeInTheDocument()
  })

  it('conclui, reabre e apaga com Desfazer', async () => {
    open('/goals/m', [testGoal({ modules: [{ id: 'x', name: '', steps: [step('a', 'JSX', '2026-12-28')] }] })])
    clickOn('Concluir meta')
    expect(screen.getByText('Concluída')).toBeInTheDocument()
    clickOn('Reabrir meta')
    await act(async () => clickOn('Apagar meta'))
    expect(screen.getByText('Meta apagada')).toBeInTheDocument()
    clickOn('Desfazer')
    expect(readSaved('goals')[0].name).toBe('React course')
  })

  it('uma meta que não existe leva de volta à lista', async () => {
    const { router } = open('/goals/nada')
    expect(screen.getByRole('heading', { name: 'Meta não encontrada' })).toBeInTheDocument()
    await act(async () => clickOn('Voltar para as metas'))
    expect(router.state.location.pathname).toBe('/goals')
  })
})

describe('etapas da meta em português', () => {
  it('cada campo e botão diz de qual módulo ou etapa é', () => {
    open('/goals/m')
    clickOn('Editar etapas')
    expect(screen.getByLabelText('Módulo: Basics')).toBeInTheDocument()
    expect(screen.getByLabelText('Etapa: JSX')).toBeInTheDocument()
    expect(buttonOf('Mover para cima: Basics')).toBeDisabled()
    clickOn('Mover para baixo: Basics')
    expect(readSaved('goals')[0].modules.map(({ name }) => name)).toEqual(['Hooks', 'Basics'])
    clickOn('Apagar etapa: JSX')
    expect(screen.getByText('Etapa apagada')).toBeInTheDocument()
    clickOn('Apagar módulo: Hooks')
    expect(screen.getByText('Módulo apagado')).toBeInTheDocument()
    typeIn('Novas etapas', '# Rotas\nLinks')
    expect(screen.getByText('1 módulo, 1 etapa')).toBeInTheDocument()
    clickOn('Adicionar etapas')
    clickOn('Terminar edição')
    expect(buttonOf('Editar etapas')).toBeInTheDocument()
  })

  it('sem etapas, oferece dividir a meta, e o grupo sem nome se chama Etapas', () => {
    open('/goals/m', [testGoal({ modules: [] })])
    clickOn('Dividir em etapas')
    typeIn('Novas etapas', 'JSX')
    clickOn('Adicionar etapas')
    expect(screen.getByRole('region', { name: 'Etapas' })).toBeInTheDocument()
  })
})

describe('calendário em português', () => {
  it('mostra o mês, os dias da semana e o que foi feito e planejado', () => {
    const steps = [step('a', 'JSX', '2026-12-28'), step('b', 'Props'), step('c', 'State')]
    open('/goals/calendar', [
      testGoal({ modules: [{ id: 'x', name: '', steps }] }),
      testGoal({ id: 'n', name: 'Docker', modules: [{ id: 'z', name: '', steps: [step('d', 'Imagens')] }] }),
    ])
    expect(screen.getByRole('heading', { level: 1, name: 'Calendário' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Dezembro de 2026' })).toBeInTheDocument()
    expect(textsOf('columnheader')).toEqual(['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'])
    expect(buttonOf('Ter, 29 de dez, 2 planejadas')).toHaveAttribute('aria-current', 'date')
    expect(buttonOf('Qua, 30 de dez, 1 planejada')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Ter, 29 de dez' })).toHaveTextContent('Docker, planejada')
    expect(screen.getByText('Feita')).toBeInTheDocument()
    expect(screen.getByText('Planejada')).toBeInTheDocument()
    clickOn('Seg, 28 de dez, 1 feita')
    expect(textsOf('listitem')).toEqual(['JSXReact course, feita'])
    clickOn('Dom, 27 de dez')
    expect(screen.getByText('Nenhuma etapa neste dia.')).toBeInTheDocument()
    clickOn('Próximo mês')
    expect(screen.getByRole('heading', { name: 'Janeiro de 2027' })).toBeInTheDocument()
    clickOn('Mês anterior')
    expect(textsOf('listitem')).toEqual(['PropsReact course, planejada', 'ImagensDocker, planejada'])
  })
})
