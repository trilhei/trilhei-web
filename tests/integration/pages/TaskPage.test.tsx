import { like } from '../../helpers/like'
import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { moveWithKeyboard, fakeListLayout } from '../../helpers/dnd'
import { testGoal } from '../../helpers/testGoal'
import { renderApp } from '../../helpers/renderApp'
import { readSaved } from '../../helpers/readSaved'
import type { Goal } from '@/goals/model'

const savedTask = () => readSaved('tasks')[0]

const task = { id: 'a1', title: 'Pagar conta de luz', description: 'Vence dia 20' }

describe('TaskPage', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('tasks', JSON.stringify([task]))
  })

  it('o título na lista leva a /task/<id> sem título nem descrição na URL', async () => {
    const { router } = renderApp('/')
    await userEvent.click(screen.getByRole('link', { name: /^Pagar conta de luz/ }))
    expect(router.state.location.pathname).toBe('/task/a1')
    expect(router.state.location.search).toBe('')
    expect(router.state.location.pathname).not.toContain('Pagar')
  })

  it('mostra o título e a descrição da tarefa do id', () => {
    renderApp('/task/a1')
    expect(screen.getByRole('heading', { name: 'Pagar conta de luz' })).toBeInTheDocument()
    expect(screen.getByLabelText('Description')).toHaveValue('Vence dia 20')
  })

  it('id inexistente mostra "Task not found" e o botão volta para a lista', async () => {
    const { router } = renderApp('/task/nao-existe')
    expect(screen.getByText('Task not found')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Back to the list' }))
    expect(router.state.location.pathname).toBe('/')
  })

  it('mostra quando a tarefa foi criada', () => {
    const createdAt = new Date(2026, 0, 5, 9, 7).toISOString()
    localStorage.setItem('tasks', JSON.stringify([{ ...task, createdAt }]))
    renderApp('/task/a1')
    expect(screen.getByText('Created Jan 5, 9:07 AM')).toBeInTheDocument()
  })

  it('"Delete task" exclui, volta para a lista e oferece Undo', async () => {
    const { router } = renderApp('/task/a1')
    await userEvent.click(screen.getByRole('button', { name: 'Delete task' }))
    expect(router.state.location.pathname).toBe('/')
    expect(readSaved('tasks')).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(savedTask().title).toBe('Pagar conta de luz')
  })

  it('adicionar um passo grava no storage', async () => {
    renderApp('/task/a1')
    await userEvent.type(screen.getByLabelText('New step'), 'Pegar o boleto')
    await userEvent.click(screen.getByRole('button', { name: 'Add step' }))
    expect(savedTask().subtasks.map((s) => s.title)).toEqual(['Pegar o boleto'])
    expect(screen.getByText('Now: Pegar o boleto')).toBeInTheDocument()
  })

  it('marcar o passo grava no storage e o "Agora" volta para o título', async () => {
    renderApp('/task/a1')
    await userEvent.type(screen.getByLabelText('New step'), 'Pegar o boleto')
    await userEvent.click(screen.getByRole('button', { name: 'Add step' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Step done: Pegar o boleto' }))
    expect(savedTask().subtasks[0].done).toBe(true)
    expect(screen.getByText('Now: Pagar conta de luz')).toBeInTheDocument()
  })

  it('mudar a prioridade grava no storage', async () => {
    renderApp('/task/a1')
    await userEvent.click(screen.getByRole('radio', { name: 'High' }))
    expect(savedTask().priority).toBe('high')
  })

  it('aumentar a estimativa grava no storage', () => {
    renderApp('/task/a1')
    fireEvent.click(screen.getByRole('button', { name: 'Increase estimated pomodoros' }))
    expect(savedTask().pomodorosEstimated).toBe(2)
  })

  describe('tarefa de uma etapa da trilha', () => {
    const pathStep = { id: 'e1', title: 'Transações', conceptId: 'bd-transacoes' }
    const goal = (extra = {}, step = {}) =>
      testGoal({
        pathId: 'concorrencia',
        pace: null,
        modules: [{ id: 'x', name: '', steps: [like({ ...pathStep, ...step })] }],
        ...extra,
      })
    const keep = (goals: Partial<Goal>[], extra = {}) => {
      localStorage.setItem('goals', JSON.stringify(goals))
      localStorage.setItem('tasks', JSON.stringify([{ id: 'step-e1', stepId: 'e1', title: 'Transações', ...extra }]))
    }
    const study = () => screen.queryByRole('button', { name: 'Study this topic' })

    it.each([
      ['com os nomes originais', [goal()], {}],
      ['com o título da tarefa e o da etapa mudados', [goal({}, { title: 'Outro nome' })], { title: 'Mais um' }],
    ])('%s, abre o tema certo e volta para a trilha', async (_, goals, extra) => {
      keep(goals, extra)
      const { router } = renderApp('/task/step-e1')
      await userEvent.click(study()!)
      expect(router.state.location.pathname + router.state.location.search).toBe(
        '/review/banco?concept=bd-transacoes&path=concorrencia',
      )
      expect(await screen.findByRole('radio', { name: 'Transações' })).toBeChecked()
      await userEvent.click(screen.getByRole('button', { name: 'Back' }))
      expect(router.state.location.pathname).toBe('/review/path/concorrencia')
    })

    it.each([
      ['tarefa comum', [goal()], { id: 'step-e1', stepId: null }],
      ['etapa sem conceito', [goal({}, { conceptId: null })], {}],
      ['conceito que saiu do app', [goal({}, { conceptId: 'saiu' })], {}],
      ['meta excluída', [], {}],
    ])('%s não mostra o botão', (_, goals, extra) => {
      keep(goals, extra)
      renderApp('/task/step-e1')
      expect(screen.getByRole('heading', { name: 'Transações' })).toBeInTheDocument()
      expect(study()).toBeNull()
    })

    it('acertar todos os cartões não conclui a tarefa nem a etapa', async () => {
      keep([goal()])
      renderApp('/task/step-e1')
      await userEvent.click(study()!)
      await userEvent.click(await screen.findByRole('button', { name: 'Start' }))
      for (let i = 0; i < 6; i += 1) {
        await userEvent.click(screen.getByRole('button', { name: 'Show answer' }))
        await userEvent.click(screen.getByRole('button', { name: 'I knew it' }))
      }
      expect(screen.getByText('6 of 6 right the first time')).toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: 'Back' }))
      expect(await screen.findByRole('link', { name: /Transações/ })).toHaveTextContent('Solid')
      expect(savedTask().completed).toBe(false)
      expect(readSaved('goals')[0].modules[0].steps[0].doneDate).toBeNull()
    })
  })

  describe('com relógio simulado', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2026, 11, 18, 9, 0))
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('25 minutos de foco somam 1 em pomodorosDone no storage', () => {
      renderApp('/task/a1')
      fireEvent.click(screen.getByRole('button', { name: 'Start' }))
      act(() => vi.advanceTimersByTime(25 * 60_000 + 1_000))
      expect(savedTask().pomodorosDone).toBe(1)
      expect(screen.getByText('1 of 1 pomodoros')).toBeInTheDocument()
    })

    it('sair da página com o timer rodando não deixa timer pendente', () => {
      const { unmount } = renderApp('/task/a1')
      fireEvent.click(screen.getByRole('button', { name: 'Start' }))
      expect(vi.getTimerCount()).toBeGreaterThan(0)
      unmount()
      expect(vi.getTimerCount()).toBe(0)
    })
  })

  describe('com um roteiro de três passos', () => {
    const savedSubtasks = () => savedTask().subtasks.map((s) => s.title)

    beforeEach(() => {
      fakeListLayout()
      localStorage.setItem(
        'tasks',
        JSON.stringify([
          {
            ...task,
            subtasks: [
              { id: 's1', title: 'Pegar o boleto' },
              { id: 's2', title: 'Abrir o app do banco' },
              { id: 's3', title: 'Pagar' },
            ],
          },
        ]),
      )
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('excluir um passo remove só ele do storage e da tela', async () => {
      renderApp('/task/a1')
      await userEvent.click(screen.getByRole('button', { name: 'Delete step: Abrir o app do banco' }))
      expect(savedSubtasks()).toEqual(['Pegar o boleto', 'Pagar'])
      expect(screen.queryByText('Abrir o app do banco')).not.toBeInTheDocument()
    })

    it('mover o último passo para o topo grava a nova ordem', async () => {
      renderApp('/task/a1')
      await moveWithKeyboard(screen.getByRole('button', { name: 'Drag: Pagar' }), -2)
      expect(savedSubtasks()).toEqual(['Pagar', 'Pegar o boleto', 'Abrir o app do banco'])
      expect(screen.getByText('Now: Pagar')).toBeInTheDocument()
    })
  })

  describe('editar o título', () => {
    const openEditor = async () => {
      renderApp('/task/a1')
      await userEvent.click(screen.getByRole('button', { name: 'Edit title' }))
    }

    it('abre o formulário já preenchido com o título atual', async () => {
      await openEditor()
      expect(screen.getByLabelText('Title')).toHaveValue('Pagar conta de luz')
    })

    it('salvar grava no storage, mostra o novo título e não mexe na descrição', async () => {
      await openEditor()
      await userEvent.clear(screen.getByLabelText('Title'))
      await userEvent.type(screen.getByLabelText('Title'), 'Pagar luz e água')
      await userEvent.click(screen.getByRole('button', { name: 'Save' }))

      expect(savedTask()).toMatchObject({ title: 'Pagar luz e água', description: 'Vence dia 20' })
      expect(screen.getByRole('heading', { name: 'Pagar luz e água' })).toBeInTheDocument()
      expect(screen.queryByLabelText('Title')).not.toBeInTheDocument()
      expect(screen.getByText('Now: Pagar luz e água')).toBeInTheDocument()
    })

    it('título vazio mostra o erro, não grava e continua editando', async () => {
      await openEditor()
      await userEvent.clear(screen.getByLabelText('Title'))
      await userEvent.click(screen.getByRole('button', { name: 'Save' }))
      expect(screen.getByText('Enter a task title.')).toBeInTheDocument()
      expect(savedTask().title).toBe('Pagar conta de luz')
      expect(screen.getByLabelText('Title')).toBeInTheDocument()
    })

    it('Cancelar descarta o que foi digitado', async () => {
      await openEditor()
      await userEvent.type(screen.getByLabelText('Title'), ' XYZ')
      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
      expect(savedTask().title).toBe('Pagar conta de luz')
      expect(screen.getByRole('heading', { name: 'Pagar conta de luz' })).toBeInTheDocument()
    })

    it('Esc também cancela a edição', async () => {
      await openEditor()
      await userEvent.type(screen.getByLabelText('Title'), ' XYZ{Escape}')
      expect(screen.queryByLabelText('Title')).not.toBeInTheDocument()
      expect(savedTask().title).toBe('Pagar conta de luz')
    })

    it('respeita o limite de tamanho do modelo', async () => {
      await openEditor()
      expect(screen.getByLabelText('Title')).toHaveAttribute('maxLength', '200')
    })

    it('o novo título aparece no card da lista ao voltar', async () => {
      await openEditor()
      await userEvent.clear(screen.getByLabelText('Title'))
      await userEvent.type(screen.getByLabelText('Title'), 'Conta paga?')
      await userEvent.click(screen.getByRole('button', { name: 'Save' }))
      await userEvent.click(screen.getByRole('button', { name: 'Back' }))
      expect(screen.getByText('Conta paga?')).toBeInTheDocument()
    })
  })

  describe('bloco da descrição', () => {
    const field = () => screen.getByLabelText('Description')

    it('uma tarefa sem descrição convida a escrever, e o texto é gravado', async () => {
      localStorage.setItem('tasks', JSON.stringify([{ ...task, description: '' }]))
      renderApp('/task/a1')
      expect(field()).toHaveValue('')
      expect(field()).toHaveAttribute('placeholder', 'Add a description')
      await userEvent.type(field(), 'Uma lição e uma revisão')
      await userEvent.tab()
      expect(savedTask().description).toBe('Uma lição e uma revisão')
      expect(field()).toHaveValue('Uma lição e uma revisão')
    })

    it('grava enquanto a pessoa digita, antes de ela sair do campo', async () => {
      renderApp('/task/a1')
      await userEvent.type(field(), '{Enter}Pelo app')
      expect(field()).toHaveFocus()
      expect(savedTask().description).toBe('Vence dia 20\nPelo app')
    })

    it('Esc volta ao texto de antes da edição e sai do campo', async () => {
      renderApp('/task/a1')
      await userEvent.type(field(), ' errado{Escape}')
      expect(field()).toHaveValue('Vence dia 20')
      expect(field()).not.toHaveFocus()
      expect(savedTask().description).toBe('Vence dia 20')
    })

    it('apagar todo o texto deixa a tarefa sem descrição', async () => {
      renderApp('/task/a1')
      await userEvent.clear(field())
      await userEvent.tab()
      expect(savedTask().description).toBe('')
    })

    it('entrar e sair sem digitar não muda a tarefa', async () => {
      renderApp('/task/a1')
      const before = savedTask()
      await userEvent.click(field())
      await userEvent.tab()
      expect(savedTask()).toEqual(before)
    })

    it('respeita o limite de 2.000 caracteres do modelo', () => {
      renderApp('/task/a1')
      expect(field()).toHaveAttribute('maxLength', '2000')
    })

    it('vem antes do timer e das etapas', () => {
      renderApp('/task/a1')
      const afterDescription = (element: HTMLElement) =>
        Boolean(field().compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING)
      expect(afterDescription(screen.getByRole('timer'))).toBe(true)
      expect(afterDescription(screen.getByRole('heading', { name: 'Steps' }))).toBe(true)
    })
  })
})
