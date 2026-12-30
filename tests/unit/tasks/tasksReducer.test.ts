import { like } from '../../helpers/like'
import { describe, expect, it } from 'vitest'
import { createTask } from '@/tasks/model'
import { tasksReducer } from '@/tasks/tasksReducer'
import type { Task } from '@/tasks/model'

const NOW = '2026-12-18T12:00:00.000Z'
const DEPOIS = '2026-12-19T08:30:00.000Z'

const congelar = (list: Task[]) => Object.freeze(list.map((t) => Object.freeze({ ...t }))) as Task[]

const a = createTask('A', 'desc A', NOW, 'a')
const b = createTask('B', '', NOW, 'b')

describe('tasksReducer', () => {
  it('add acrescenta ao fim uma tarefa com todos os campos do modelo', () => {
    const state = tasksReducer(congelar([a]), {
      type: 'add',
      title: 'Nova',
      description: 'text',
      now: DEPOIS,
      id: 'n1',
    })
    expect(state).toHaveLength(2)
    expect(state[1]).toEqual(createTask('Nova', 'text', DEPOIS, 'n1'))
  })

  it('add grava o prazo e a repetição escolhidos, com o dia do mês na mensal', () => {
    const [, nova] = tasksReducer(congelar([a]), {
      type: 'add',
      title: 'Contas',
      description: '',
      now: DEPOIS,
      id: 'n1',
      dueDate: '2027-01-08',
      repeat: 'monthly',
    })
    expect(nova).toMatchObject({ dueDate: '2027-01-08', repeat: 'monthly', repeatDay: 8, todaySince: null })
  })

  it('setFocusMinutes grava só as opções oferecidas, e a próxima ocorrência herda', () => {
    const list = congelar([{ ...a, dueDate: '2026-12-23', repeat: 'daily' }])
    const mudada = tasksReducer(list, { type: 'setFocusMinutes', id: a.id, minutes: 10 })
    expect(mudada[0].focusMinutes).toBe(10)
    expect(tasksReducer(list, { type: 'setFocusMinutes', id: a.id, minutes: like(7) })).toBe(list)
    const [, dueDate] = tasksReducer(congelar(mudada), { type: 'toggle', id: a.id, now: DEPOIS, nextId: 'n' })
    expect(dueDate).toMatchObject({ id: 'n', focusMinutes: 10, pomodorosDone: 0 })
  })

  it('add sem prazo descarta a repetição', () => {
    const [, nova] = tasksReducer(congelar([a]), {
      type: 'add',
      title: 'X',
      description: '',
      now: DEPOIS,
      id: 'n1',
      dueDate: null,
      repeat: 'daily',
    })
    expect(nova).toMatchObject({ dueDate: null, repeat: null })
  })

  it('toggle marca como concluída e grava completedAt com a data atual', () => {
    const [task] = tasksReducer(congelar([a]), like({ type: 'toggle', id: 'a', now: DEPOIS }))
    expect(task.completed).toBe(true)
    expect(task.completedAt).toBe(DEPOIS)
  })

  it('toggle de uma tarefa concluída desmarca e volta completedAt para null', () => {
    const completed = { ...a, completed: true, completedAt: NOW }
    const [task] = tasksReducer(congelar([completed]), like({ type: 'toggle', id: 'a', now: DEPOIS }))
    expect(task.completed).toBe(false)
    expect(task.completedAt).toBeNull()
  })

  it('toggle não mexe nas outras tarefas', () => {
    const state = tasksReducer(congelar([a, b]), like({ type: 'toggle', id: 'a', now: DEPOIS }))
    expect(state[1]).toEqual(b)
  })

  it('remove tira só a tarefa com o id informado', () => {
    expect(tasksReducer(congelar([a, b]), { type: 'remove', id: 'a' })).toEqual([b])
  })

  it('plan na mesma seção muda só a posição e mantém todos os campos de todas as tarefas', () => {
    const c = createTask('C', 'desc C', NOW, 'c')
    const state = tasksReducer(congelar([a, b, c]), {
      type: 'plan',
      id: 'c',
      section: 'later',
      beforeId: 'a',
      today: '2026-12-23',
    })
    expect(state).toEqual([c, a, b])
  })

  it('ação desconhecida devolve o mesmo estado', () => {
    const state = congelar([a])
    expect(tasksReducer(state, like({ type: 'inexistente' }))).toBe(state)
  })

  describe('detalhes da tarefa', () => {
    const comPassos = {
      ...a,
      subtasks: [
        { id: 's1', title: 'Um', done: false },
        { id: 's2', title: 'Dois', done: false },
        { id: 's3', title: 'Três', done: true },
      ],
    }

    it('setPriority grava a prioridade válida', () => {
      const [t] = tasksReducer(congelar([a]), { type: 'setPriority', id: 'a', priority: 'high' })
      expect(t.priority).toBe('high')
    })

    it('setPriority ignora prioridade inválida', () => {
      const [t] = tasksReducer(congelar([a]), { type: 'setPriority', id: 'a', priority: like('urgente') })
      expect(t.priority).toBe('medium')
    })

    it.each([
      [5, 5],
      [0, 1],
      [99, 20],
      [3.6, 4],
    ])('setEstimate com %s grava %s', (value, esperado) => {
      const [t] = tasksReducer(congelar([a]), { type: 'setEstimate', id: 'a', value })
      expect(t.pomodorosEstimated).toBe(esperado)
    })

    it('setEstimate ignora valor que não é número', () => {
      const [t] = tasksReducer(congelar([a]), { type: 'setEstimate', id: 'a', value: Number.NaN })
      expect(t.pomodorosEstimated).toBe(1)
    })

    it('addSubtask acrescenta o passo ao fim com done falso e título sem espaços nas pontas', () => {
      const [t] = tasksReducer(congelar([comPassos]), { type: 'addSubtask', id: 'a', title: '  Quatro ', subId: 's4' })
      expect(t.subtasks.at(-1)).toEqual({ id: 's4', title: 'Quatro', done: false })
      expect(t.subtasks).toHaveLength(4)
    })

    it('addSubtask ignora título só com espaços', () => {
      const state = congelar([comPassos])
      const [t] = tasksReducer(state, { type: 'addSubtask', id: 'a', title: '   ', subId: 's4' })
      expect(t.subtasks).toHaveLength(3)
    })

    it('toggleSubtask inverte o done só do passo informado', () => {
      const [t] = tasksReducer(congelar([comPassos]), { type: 'toggleSubtask', id: 'a', subId: 's1' })
      expect(t.subtasks.map((s) => s.done)).toEqual([true, false, true])
    })

    it('removeSubtask remove o passo', () => {
      const [t] = tasksReducer(congelar([comPassos]), { type: 'removeSubtask', id: 'a', subId: 's2' })
      expect(t.subtasks.map((s) => s.id)).toEqual(['s1', 's3'])
    })

    it('moveSubtask muda a posição do passo', () => {
      const [t] = tasksReducer(congelar([comPassos]), { type: 'moveSubtask', id: 'a', from: 2, to: 0 })
      expect(t.subtasks.map((s) => s.id)).toEqual(['s3', 's1', 's2'])
    })

    it('incrementPomodoro soma exatamente 1 em pomodorosDone', () => {
      const [t] = tasksReducer(congelar([{ ...a, pomodorosDone: 2 }]), { type: 'incrementPomodoro', id: 'a' })
      expect(t.pomodorosDone).toBe(3)
    })

    it('as ações de detalhe não mexem nas outras tarefas', () => {
      const state = tasksReducer(congelar([comPassos, b]), { type: 'incrementPomodoro', id: 'a' })
      expect(state[1]).toEqual(b)
    })
  })

  describe('setTitle e setDescription', () => {
    const completa = {
      ...a,
      priority: 'high',
      subtasks: [{ id: 's1', title: 'Passo', done: true }],
      pomodorosDone: 2,
      description: 'antiga',
    }

    it('setTitle troca só o título, sem espaços nas pontas', () => {
      const [task] = tasksReducer(congelar([like(completa)]), { type: 'setTitle', id: 'a', title: '  Novo título ' })
      expect(task).toEqual({ ...completa, title: 'Novo título' })
    })

    it('título vazio ou só com espaços é ignorado e devolve o mesmo estado', () => {
      const state = congelar([a, b])
      expect(tasksReducer(state, { type: 'setTitle', id: 'a', title: '   ' })).toBe(state)
    })

    it('setDescription troca só a descrição, mantém as quebras de linha e tira os espaços das pontas', () => {
      const [task] = tasksReducer(congelar([like(completa)]), {
        type: 'setDescription',
        id: 'a',
        description: ' linha 1\nlinha 2  ',
      })
      expect(task).toEqual({ ...completa, description: 'linha 1\nlinha 2' })
    })

    it('setDescription aceita texto vazio, para apagar a descrição', () => {
      const [task] = tasksReducer(congelar([like(completa)]), { type: 'setDescription', id: 'a', description: '' })
      expect(task.description).toBe('')
    })

    it.each([
      { type: 'setTitle', id: 'b', title: 'B2' },
      { type: 'setDescription', id: 'b', description: 'd' },
    ])('$type só altera a tarefa do id informado', (action) => {
      const before = congelar([a, b])
      const later = tasksReducer(before, like(action))
      expect(later[0]).toBe(before[0])
      expect(later[1]).not.toBe(before[1])
    })
  })
})

describe('restore', () => {
  const list = [{ id: 'a' }, { id: 'c' }]

  it('recoloca a tarefa na posição original sem alterar a lista recebida', () => {
    const r = tasksReducer(like(Object.freeze(list)), { type: 'restore', task: like({ id: 'b' }), index: 1 })
    expect(r.map((t) => t.id)).toEqual(['a', 'b', 'c'])
  })

  it('posição além do fim coloca por último, e id já presente não duplica', () => {
    expect(tasksReducer(like(list), { type: 'restore', task: like({ id: 'b' }), index: 9 }).map((t) => t.id)).toEqual([
      'a',
      'c',
      'b',
    ])
    expect(tasksReducer(like(list), { type: 'restore', task: like({ id: 'a' }), index: 0 })).toBe(list)
  })
})

describe('import', () => {
  const currentItems = [{ id: 'a', title: 'Minha' }]
  const doArquivo = [
    { id: 'a', title: 'Do arquivo' },
    { id: 'b', title: 'Nova' },
  ]

  it('juntar acrescenta só as novas e não toca na que já existe', () => {
    const r = tasksReducer(like(currentItems), { type: 'import', mode: 'merge', tasks: like(doArquivo) })
    expect(r).toEqual([
      { id: 'a', title: 'Minha' },
      { id: 'b', title: 'Nova' },
    ])
    expect(r[0]).toBe(currentItems[0])
  })

  it('substituir troca a lista inteira', () => {
    expect(tasksReducer(like(currentItems), { type: 'import', mode: 'replace', tasks: like(doArquivo) })).toEqual(
      doArquivo,
    )
  })
})
