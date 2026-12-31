import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../helpers/renderApp'
import type { Language } from '@/language/languages'

const focus = (id: string, taskId: string, title: string, day: number, minutes = 25) => ({
  id,
  taskId,
  title,
  at: new Date(2026, 11, day, 9).toISOString(),
  minutes,
})
const task = (id: string, title: string, day: number | null, pomodorosEstimated: number, pomodorosDone: number) => ({
  id,
  title,
  completed: day !== null,
  completedAt: day && new Date(2026, 11, day, 10).toISOString(),
  pomodorosEstimated,
  pomodorosDone,
})
const items = (name: string) =>
  within(screen.getByRole('list', { name }))
    .getAllByRole('listitem')
    .map((li) => li.textContent)

function openWith(tasks: object[], focusSessions: object[], language: Language = 'pt') {
  localStorage.setItem('tasks', JSON.stringify(tasks))
  localStorage.setItem('focusSessions', JSON.stringify(focusSessions))
  return renderApp('/summary', { language })
}

describe('resumo em português', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 23, 9, 0))
    localStorage.clear()
  })
  afterEach(() => vi.useRealTimers())

  it('mostra a semana, os dias a partir de segunda e os totais', () => {
    openWith([task('a', 'Relatório', 22, 2, 3)], [focus('1', 'a', 'Relatório', 21), focus('2', 'a', 'Relatório', 21)])
    expect(screen.getByRole('heading', { level: 1, name: 'Resumo da semana' })).toBeInTheDocument()
    expect(screen.getByText('21 de dez a 27 de dez')).toBeInTheDocument()
    expect(items('Tempo de foco por dia')).toEqual([
      'Seg50 min',
      'Ter0 min',
      'Qua0 min',
      'Qui0 min',
      'Sex0 min',
      'Sáb0 min',
      'Dom0 min',
    ])
    expect(screen.getByText('Tempo de foco').parentElement).toHaveTextContent('50 min')
    expect(screen.getByText('Tarefa concluída').parentElement).toHaveTextContent('1')
  })

  it('diz a situação, o previsto e o feito de cada tarefa', () => {
    openWith(
      [
        task('a', 'Relatório', 22, 2, 3),
        task('b', 'Leitura', null, 1, 1),
        task('c', 'Corrida', 21, 1, 0),
        task('d', 'Corrida', 22, 1, 0),
      ],
      [focus('1', 'a', 'Relatório', 21, 30), focus('2', 'b', 'Leitura', 22, 20), focus('3', 'x', 'Antiga', 22, 10)],
    )
    expect(items('O que você fez')).toEqual([
      'RelatórioConcluída, 2 previstos, 3 feitos30 min',
      'LeituraNão concluída, 1 previsto, 1 feito20 min',
      'AntigaApagada, 1 feito10 min',
      'Corrida2 vezes, 2 previstos, 0 feitos',
    ])
    expect(screen.getByText('Tarefas concluídas').parentElement).toHaveTextContent('3')
  })

  it.each([
    ['pt', 'O que você fez', ['Revisão2 focos feitos50 min', 'ReviewNão concluída, 1 previsto, 1 feito10 min']],
    ['en', 'What you did', ['ReviewDid 250 min', 'ReviewNot completed, estimated 1, did 110 min']],
  ] as const)('em "%s", só o foco feito na revisão troca de nome, e o gravado não muda', (language, list, expected) => {
    openWith(
      [task('a', 'Review', null, 1, 1)],
      [focus('1', 'review', 'Review', 21), focus('2', 'review', 'Review', 22), focus('3', 'a', 'Review', 22, 10)],
      language,
    )
    const saved = localStorage.getItem('focusSessions')
    expect(items(list)).toEqual(expected)
    expect(localStorage.getItem('focusSessions')).toBe(saved)
  })

  it('uma semana vazia diz isso, e as setas têm nome', () => {
    openWith([], [])
    expect(screen.getByText('Nada registrado nesta semana.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Próxima semana' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Semana anterior' }))
    expect(screen.getByText('14 de dez a 20 de dez')).toBeInTheDocument()
  })
})
