import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { readSaved } from '../../helpers/readSaved'
import { renderApp } from '../../helpers/renderApp'

const TODAY = '2026-12-23'
const buttonOf = (name: string) => screen.getByRole('button', { name })
const section = (name: string) => screen.getByRole('region', { name })
const infoOf = (title: string) => screen.getByRole('link', { name: new RegExp(`^${title}`) }).textContent

function open(path: string, tasks: object[]) {
  localStorage.setItem('tasks', JSON.stringify(tasks))
  return renderApp(path, { language: 'pt', alerts: fakeAlerts() })
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 23, 9))
  localStorage.clear()
})
afterEach(() => vi.useRealTimers())

describe('lista em português', () => {
  it('mostra o dia, o convite e o formulário', () => {
    open('/', [])
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Qua, 23 de dez')
    expect(screen.getByText('Nenhuma tarefa ainda. Adicione a primeira aqui em cima!')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Nova tarefa')).toHaveAccessibleName('Título da tarefa')
    expect(screen.getByText('Para hoje')).toBeInTheDocument()
    const repeat = screen.getByRole('combobox', { name: 'Repetição' })
    expect(within(repeat).getAllByRole('option')).toHaveLength(5)
    expect(repeat).toHaveTextContent('Todo diaDias úteisToda semanaTodo mêsNão repetir')
    fireEvent.click(buttonOf('Adicionar'))
    expect(screen.getByRole('alert')).toHaveTextContent('Escreva o título da tarefa.')
    fireEvent.change(screen.getByLabelText('Prazo'), { target: { value: '' } })
    expect(screen.getByText('Sem prazo')).toBeInTheDocument()
  })

  it('mostra as seções e a linha de cada tarefa como uma frase', () => {
    open('/', [
      { id: 'a', title: 'Ler', priority: 'high', dueDate: '2026-12-22', repeat: 'weekdays' },
      { id: 'b', title: 'Correr', priority: 'low', todaySince: '2026-12-20', focusMinutes: 10 },
      { id: 'c', title: 'Cozinhar', createdAt: new Date(2026, 11, 22, 8).toISOString() },
      { id: 'd', title: 'Nadar', createdAt: new Date(2026, 11, 20, 8).toISOString() },
      { id: 'e', title: 'Andar', completed: true, completedAt: new Date(2026, 11, 21, 9).toISOString() },
    ])
    expect(section('Hoje')).toHaveTextContent('0 de 2 concluídas')
    expect(infoOf('Ler')).toBe('LerPrioridade altaAtrasada, dias úteis')
    expect(screen.getByText('Atrasada')).toHaveClass('text-tomate-escuro')
    expect(infoOf('Correr')).toBe('CorrerPrioridade baixaDe 3 dias atrás, 10 min')
    expect(within(section('Depois')).getAllByRole('listitem')).toHaveLength(2)
    expect(infoOf('Cozinhar')).toBe('CozinharPrioridade médiaPendente há 1 dia')
    expect(infoOf('Nadar')).toBe('NadarPrioridade médiaPendente há 3 dias')
    expect(buttonOf('Concluída: Ler')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Fazer hoje' })).toHaveLength(2)
    const old = screen.getByText('Concluídas (1)')
    old.closest('details')!.open = true
    fireEvent(old.closest('details')!, new Event('toggle'))
    expect(section('Seg, 21 de dez')).toHaveTextContent('Andar')
  })

  it('adiar avisa que foi para amanhã e deixa desfazer', () => {
    open('/', [{ id: 'a', title: 'Ler', dueDate: TODAY }])
    fireEvent.click(buttonOf('Mover para Depois'))
    expect(screen.getByText('Adiada para amanhã')).toBeInTheDocument()
    fireEvent.click(buttonOf('Desfazer'))
    expect(readSaved('tasks')[0].dueDate).toBe(TODAY)
  })
})

describe('revisão de uma tarefa de estudo em português', () => {
  it.each([
    ['Em 3 dias', 'Revisão marcada para 26 de dez'],
    ['Amanhã', 'Revisão marcada para amanhã'],
  ])('"%s" cria a revisão com um prefixo só', (option, notice) => {
    open('/', [{ id: 'a', title: 'Review: Docker', study: true, todaySince: TODAY }])
    fireEvent.click(buttonOf('Concluída: Review: Docker'))
    const question = screen.getByRole('group', { name: 'Revisar de novo?' })
    expect(within(question).getByRole('button', { name: 'Sem revisão' })).toBeInTheDocument()
    fireEvent.click(within(question).getByRole('button', { name: option }))
    expect(screen.getByText(notice)).toBeInTheDocument()
    expect(readSaved('tasks').map(({ title }) => title)).toEqual(['Review: Docker', 'Revisão: Docker'])
  })
})

describe('detalhes em português', () => {
  const task = {
    id: 'a',
    title: 'Ler',
    dueDate: TODAY,
    createdAt: new Date(2026, 0, 5, 9, 7).toISOString(),
    subtasks: [
      { id: '1', title: 'Capítulo 1', done: true },
      { id: '2', title: 'Capítulo 2' },
    ],
  }

  it('mostra os campos, as etapas e a data de criação', () => {
    open('/task/a', [task])
    expect(screen.getByRole('textbox', { name: 'Descrição' })).toHaveAttribute('placeholder', 'Adicionar uma descrição')
    expect(screen.getByRole('heading', { name: 'Etapas' })).toBeInTheDocument()
    expect(screen.getByText('1 de 2')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Etapas feitas' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Etapa feita: Capítulo 1' })).toBeChecked()
    expect(buttonOf('Apagar etapa: Capítulo 2')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Nova etapa' })).toBeInTheDocument()
    expect(screen.getByLabelText('Prazo')).toHaveValue(TODAY)
    expect(screen.getByRole('combobox', { name: 'Repetição' })).toHaveTextContent('Não repetirTodo dia')
    expect(screen.getByRole('group', { name: 'Prioridade' })).toHaveTextContent('BaixaMédiaAlta')
    expect(screen.getByRole('checkbox', { name: 'Tarefa de estudo' })).toHaveAccessibleDescription(
      'Ajuda a lembrar depois de cada foco e a revisar mais tarde.',
    )
    expect(screen.getByText('Criada em 5 de jan, 09:07')).toBeInTheDocument()
    fireEvent.click(buttonOf('Adicionar'))
    expect(screen.getByText('Escreva a etapa.')).toBeInTheDocument()
    fireEvent.click(buttonOf('Tirar o prazo'))
    expect(readSaved('tasks')[0].dueDate).toBeNull()
  })

  it('edita o título e apaga a tarefa', () => {
    open('/task/a', [{ ...task, subtasks: [] }])
    expect(screen.getByText('Divida a tarefa em etapas para acompanhar o andamento.')).toBeInTheDocument()
    fireEvent.click(buttonOf('Editar título'))
    fireEvent.change(screen.getByRole('textbox', { name: 'Título' }), { target: { value: ' ' } })
    fireEvent.click(buttonOf('Salvar'))
    expect(screen.getByText('Escreva o título da tarefa.')).toBeInTheDocument()
    fireEvent.click(buttonOf('Cancelar'))
    fireEvent.click(buttonOf('Apagar tarefa'))
    expect(screen.getByText('Tarefa apagada')).toBeInTheDocument()
  })

  it('uma tarefa que não existe leva de volta para a lista', () => {
    open('/task/nada', [])
    expect(screen.getByRole('heading', { name: 'Tarefa não encontrada' })).toBeInTheDocument()
    expect(buttonOf('Voltar para a lista')).toBeInTheDocument()
  })
})
